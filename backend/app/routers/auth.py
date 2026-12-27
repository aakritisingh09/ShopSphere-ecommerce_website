
import hashlib
import secrets
import logging

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import get_db
from app.models.user import User
from app.models.email_otp import EmailOTP
from app.models.password_reset_otp import PasswordResetOTP

from app.schemas.user import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse
)

from app.utils.security import hash_password, verify_password
from app.utils.tokens import create_access_token
from app.utils.dependencies import get_current_user
from app.utils.otp_service import (
    generate_otp,
    hash_otp,
    verify_otp
)

from app.utils.email_service import (
    send_otp_email,
    send_password_reset_otp_email,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# =========================================================
# CONFIGURATION
# =========================================================

OTP_EXPIRY_MINUTES = 5
OTP_RESEND_SECONDS = 60
MAX_OTP_ATTEMPTS = 5
RESET_TOKEN_EXPIRY_MINUTES = 10


# =========================================================
# REQUEST SCHEMAS
# =========================================================

class OTPVerificationRequest(BaseModel):
    email: EmailStr
    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class ResendOTPRequest(BaseModel):
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class VerifyPasswordResetOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class ResetPasswordRequest(BaseModel):
    reset_token: str = Field(
        min_length=32,
        max_length=128
    )

    new_password: str = Field(
        min_length=8,
        max_length=72
    )


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_utc_now():
    return datetime.now(timezone.utc)


def make_aware(value):
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value


def normalize_email(email: str) -> str:
    return email.strip().lower()


def check_resend_cooldown(pending, now):
    if pending.last_sent_at:
        last_sent = make_aware(pending.last_sent_at)

        elapsed = (now - last_sent).total_seconds()

        if elapsed < OTP_RESEND_SECONDS:
            remaining = max(
                1,
                OTP_RESEND_SECONDS - int(elapsed)
            )

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f"Please wait {remaining} seconds "
                    "before requesting another OTP."
                )
            )


def create_auth_token(user):
    return create_access_token({
        "sub": str(user.id),
        "role": user.role
    })


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def send_saved_otp(
    db,
    email,
    otp,
    pending,
    email_sender
):
    """
    Send OTP using the configured email provider.

    On delivery failure, restore the resend cooldown
    so the user can retry immediately.
    """

    try:
        result = email_sender(email, otp)

        if result is False:
            raise RuntimeError(
                "Email provider reported delivery failure."
            )

    except Exception:
        logger.exception(
            "OTP email delivery failed."
        )

        try:
            pending.last_sent_at = (
                get_utc_now()
                - timedelta(seconds=OTP_RESEND_SECONDS)
            )

            db.commit()

        except SQLAlchemyError:
            db.rollback()

            logger.exception(
                "Failed to restore OTP resend cooldown."
            )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Unable to send OTP email. "
                "Please try again later."
            )
        )


def get_pending_registration(db, email):
    return (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email)
        .with_for_update()
        .first()
    )


# =========================================================
# REGISTER USER
# =========================================================

@router.post("/register")
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    email = normalize_email(user_data.email)
    now = get_utc_now()

    try:
        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered."
            )

        pending = get_pending_registration(db, email)

        if pending:
            check_resend_cooldown(pending, now)

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        "Maximum OTP attempts exceeded. "
                        "Please try again later."
                    )
                )

        otp = generate_otp()

        password_hash = hash_password(
            user_data.password
        )

        if pending:
            pending.full_name = user_data.full_name.strip()
            pending.hashed_password = password_hash
            pending.otp_hash = hash_otp(otp)

            pending.expires_at = (
                now + timedelta(minutes=OTP_EXPIRY_MINUTES)
            )

            pending.last_sent_at = now

            # Reset attempts for newly issued OTP.
            pending.attempts = 0

        else:
            pending = EmailOTP(
                full_name=user_data.full_name.strip(),
                email=email,
                hashed_password=password_hash,
                otp_hash=hash_otp(otp),
                expires_at=(
                    now + timedelta(minutes=OTP_EXPIRY_MINUTES)
                ),
                attempts=0,
                last_sent_at=now
            )

            db.add(pending)

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration already exists. Please try again."
        )

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Registration database operation failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process registration."
        )

    send_saved_otp(
        db,
        email,
        otp,
        pending,
        send_otp_email
    )

    return {
        "message": "OTP sent successfully. Please check your email."
    }


# =========================================================
# VERIFY REGISTRATION OTP
# =========================================================

@router.post(
    "/verify-otp",
    response_model=TokenResponse
)
def verify_registration_otp(
    data: OTPVerificationRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)

    try:
        pending = get_pending_registration(db, email)

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=(
                    "No pending registration found. "
                    "Please register again."
                )
            )

        now = get_utc_now()

        if now >= make_aware(pending.expires_at):
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired. Please register again."
            )

        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded."
            )

        if not verify_otp(data.otp, pending.otp_hash):
            pending.attempts += 1

            remaining = (
                MAX_OTP_ATTEMPTS - pending.attempts
            )

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                db.delete(pending)

            db.commit()

            if remaining <= 0:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded."
                )

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Incorrect OTP. "
                    f"{remaining} attempts remaining."
                )
            )

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered."
            )

        new_user = User(
            full_name=pending.full_name,
            email=email,
            hashed_password=pending.hashed_password,
            role="user",
            is_active=True
        )

        db.add(new_user)
        db.delete(pending)

        db.commit()
        db.refresh(new_user)

        token = create_auth_token(new_user)

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": new_user
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered. Please log in."
        )

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Registration OTP verification failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete registration."
        )


# =========================================================
# RESEND REGISTRATION OTP
# =========================================================

@router.post("/resend-otp")
def resend_registration_otp(
    data: ResendOTPRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)
    now = get_utc_now()

    try:
        pending = get_pending_registration(db, email)

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No pending registration found."
            )

        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded."
            )

        check_resend_cooldown(pending, now)

        otp = generate_otp()

        pending.otp_hash = hash_otp(otp)

        pending.expires_at = (
            now + timedelta(minutes=OTP_EXPIRY_MINUTES)
        )

        pending.last_sent_at = now
        pending.attempts = 0

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Registration OTP resend failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process OTP resend."
        )

    send_saved_otp(
        db,
        email,
        otp,
        pending,
        send_otp_email
    )

    return {
        "message": "A new OTP has been sent to your email."
    }


# =========================================================
# FORGOT PASSWORD
# =========================================================

@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)
    now = get_utc_now()

    generic_message = (
        "If an active account exists with this email, "
        "a password reset OTP will be sent."
    )

    try:
        user = db.query(User).filter(
            User.email == email,
            User.is_active.is_(True)
        ).first()

        if not user:
            return {"message": generic_message}

        pending = (
            db.query(PasswordResetOTP)
            .filter(PasswordResetOTP.email == email)
            .with_for_update()
            .first()
        )

        if pending:
            check_resend_cooldown(pending, now)

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                db.delete(pending)
                db.commit()

                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded."
                )

        otp = generate_otp()

        if pending:
            pending.otp_hash = hash_otp(otp)

            pending.expires_at = (
                now + timedelta(minutes=OTP_EXPIRY_MINUTES)
            )

            pending.last_sent_at = now
            pending.verified_at = None
            pending.reset_token_hash = None
            pending.attempts = 0

        else:
            pending = PasswordResetOTP(
                email=email,
                otp_hash=hash_otp(otp),
                expires_at=(
                    now + timedelta(minutes=OTP_EXPIRY_MINUTES)
                ),
                verified_at=None,
                reset_token_hash=None,
                attempts=0,
                last_sent_at=now
            )

            db.add(pending)

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Forgot password database operation failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process password recovery."
        )

    send_saved_otp(
        db,
        email,
        otp,
        pending,
        send_password_reset_otp_email
    )

    return {"message": generic_message}


# =========================================================
# RESEND PASSWORD RESET OTP
# =========================================================

@router.post("/resend-password-reset-otp")
def resend_password_reset_otp(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)
    now = get_utc_now()

    try:
        pending = (
            db.query(PasswordResetOTP)
            .filter(PasswordResetOTP.email == email)
            .with_for_update()
            .first()
        )

        user = db.query(User).filter(
            User.email == email,
            User.is_active.is_(True)
        ).first()

        if not pending or not user:
            return {
                "message": (
                    "If the recovery request is valid, "
                    "a new OTP will be sent."
                )
            }

        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded."
            )

        check_resend_cooldown(pending, now)

        otp = generate_otp()

        pending.otp_hash = hash_otp(otp)

        pending.expires_at = (
            now + timedelta(minutes=OTP_EXPIRY_MINUTES)
        )

        pending.last_sent_at = now
        pending.verified_at = None
        pending.reset_token_hash = None
        pending.attempts = 0

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Password reset OTP resend failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to resend password reset OTP."
        )

    send_saved_otp(
        db,
        email,
        otp,
        pending,
        send_password_reset_otp_email
    )

    return {
        "message": "A new password reset OTP has been sent."
    }


# =========================================================
# VERIFY PASSWORD RESET OTP
# =========================================================

@router.post("/verify-reset-otp")
def verify_password_reset_otp(
    data: VerifyPasswordResetOTPRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)

    try:
        pending = (
            db.query(PasswordResetOTP)
            .filter(PasswordResetOTP.email == email)
            .with_for_update()
            .first()
        )

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired password reset request."
            )

        now = get_utc_now()

        if now >= make_aware(pending.expires_at):
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired. Please request a new OTP."
            )

        if pending.verified_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has already been verified."
            )

        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded."
            )

        if not verify_otp(data.otp, pending.otp_hash):
            pending.attempts += 1

            remaining = (
                MAX_OTP_ATTEMPTS - pending.attempts
            )

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                db.delete(pending)

            db.commit()

            if remaining <= 0:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded."
                )

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Incorrect OTP. "
                    f"{remaining} attempts remaining."
                )
            )

        reset_token = secrets.token_urlsafe(48)

        pending.verified_at = now

        pending.reset_token_hash = hash_reset_token(
            reset_token
        )

        # Reset token receives its own ten-minute expiry.
        pending.expires_at = (
            now + timedelta(minutes=RESET_TOKEN_EXPIRY_MINUTES)
        )

        db.commit()

        return {
            "message": "OTP verified successfully.",
            "reset_token": reset_token
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Password reset OTP verification failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify password reset OTP."
        )


# =========================================================
# RESET PASSWORD
# =========================================================

@router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    token_hash = hash_reset_token(data.reset_token)

    try:
        pending = (
            db.query(PasswordResetOTP)
            .filter(
                PasswordResetOTP.reset_token_hash == token_hash
            )
            .with_for_update()
            .first()
        )

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired password reset token."
            )

        now = get_utc_now()

        if (
            not pending.verified_at
            or now >= (
                make_aware(pending.verified_at)
                + timedelta(minutes=RESET_TOKEN_EXPIRY_MINUTES)
            )
            or now >= make_aware(pending.expires_at)
        ):
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset authorization expired."
            )

        user = (
            db.query(User)
            .filter(
                User.email == pending.email,
                User.is_active.is_(True)
            )
            .with_for_update()
            .first()
        )

        if not user:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unable to reset password."
            )

        user.hashed_password = hash_password(
            data.new_password
        )

        # Consume the reset token.
        db.delete(pending)

        db.commit()

        return {
            "message": (
                "Password reset successfully. "
                "Please sign in with your new password."
            )
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        logger.exception(
            "Password reset failed."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password."
        )


# =========================================================
# LOGIN
# =========================================================


# =========================================================
# ADMIN LOGIN
# =========================================================

@router.post(
    "/admin/login",
    response_model=TokenResponse
)
def login_admin(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    email = normalize_email(user_data.email)

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        user_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive."
        )

    if str(user.role or "").strip().lower() != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access only."
        )

    token = create_auth_token(user)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


# =========================================================
# CUSTOMER LOGIN
# =========================================================

@router.post(
    "/login",
    response_model=TokenResponse
)
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    email = normalize_email(user_data.email)

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        user_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive."
        )

    if str(user.role or "").strip().lower() != "user":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please use the admin login."
        )

    token = create_auth_token(user)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


# =========================================================
# CURRENT USER PROFILE
# =========================================================

@router.get(
    "/me",
    response_model=UserResponse
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user
