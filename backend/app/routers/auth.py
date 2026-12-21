
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import get_db
from app.models.user import User
from app.models.email_otp import EmailOTP
from app.schemas.user import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse
)
from app.utils.security import hash_password, verify_password
from app.utils.tokens import create_access_token
from app.utils.dependencies import get_current_user
from app.utils.otp_service import generate_otp, hash_otp, verify_otp
from app.utils.email_service import send_otp_email


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# CONFIGURATION
OTP_EXPIRY_MINUTES = 5
OTP_RESEND_SECONDS = 60
MAX_OTP_ATTEMPTS = 5


# REQUEST SCHEMAS
class OTPVerificationRequest(BaseModel):
    email: EmailStr
    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class ResendOTPRequest(BaseModel):
    email: EmailStr


# HELPER FUNCTIONS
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
                detail=f"Please wait {remaining} seconds before requesting another OTP."
            )


def create_auth_token(user):
    return create_access_token({
        "sub": str(user.id),
        "role": user.role
    })


def send_saved_otp(db, email, otp, pending):
    """
    The OTP record is committed before sending email.
    If email delivery fails, release the resend cooldown
    so the user can retry.
    """

    try:
        send_otp_email(email, otp)

    except Exception:
        try:
            pending.last_sent_at = (
                get_utc_now() - timedelta(seconds=OTP_RESEND_SECONDS)
            )
            db.commit()

        except SQLAlchemyError:
            db.rollback()

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to send verification email. Please try again later."
        )


# REGISTER USER — SEND OTP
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

        pending = db.query(EmailOTP).filter(
            EmailOTP.email == email
        ).with_for_update().first()

        if pending:
            check_resend_cooldown(pending, now)

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded. Please try again later."
                )

        otp = generate_otp()

        hashed_password = hash_password(user_data.password)

        if pending:
            pending.full_name = user_data.full_name.strip()
            pending.hashed_password = hashed_password
            pending.otp_hash = hash_otp(otp)
            pending.expires_at = now + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            )
            pending.last_sent_at = now

            # Do not reset the attempt counter.

        else:
            pending = EmailOTP(
                full_name=user_data.full_name.strip(),
                email=email,
                hashed_password=hashed_password,
                otp_hash=hash_otp(otp),
                expires_at=now + timedelta(
                    minutes=OTP_EXPIRY_MINUTES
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

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process registration."
        )

    send_saved_otp(db, email, otp, pending)

    return {
        "message": "OTP sent successfully. Please check your email."
    }


# VERIFY OTP — CREATE ACCOUNT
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
        pending = db.query(EmailOTP).filter(
            EmailOTP.email == email
        ).with_for_update().first()

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No pending registration found. Please register again."
            )

        now = get_utc_now()
        expiry = make_aware(pending.expires_at)

        # CHECK EXPIRATION
        if now >= expiry:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired. Please register again."
            )

        # CHECK MAXIMUM ATTEMPTS
        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded. Please register again."
            )

        # VERIFY OTP
        if not verify_otp(data.otp, pending.otp_hash):

            pending.attempts += 1
            remaining = MAX_OTP_ATTEMPTS - pending.attempts

            if pending.attempts >= MAX_OTP_ATTEMPTS:
                db.delete(pending)

            db.commit()

            if remaining <= 0:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded. Please register again."
                )

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Incorrect OTP. {remaining} attempts remaining."
            )

        # CHECK EXISTING USER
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

        # CREATE USER
        new_user = User(
            full_name=pending.full_name,
            email=email,
            hashed_password=pending.hashed_password,
            role="user"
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
        # A previous operation may already have committed.
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email may already be registered. Please log in."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete registration."
        )


# RESEND OTP
@router.post("/resend-otp")
def resend_registration_otp(
    data: ResendOTPRequest,
    db: Session = Depends(get_db)
):
    email = normalize_email(data.email)
    now = get_utc_now()

    try:
        pending = db.query(EmailOTP).filter(
            EmailOTP.email == email
        ).with_for_update().first()

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No pending registration found. Please register again."
            )

        # Do not allow resending after the attempt limit.
        if pending.attempts >= MAX_OTP_ATTEMPTS:
            db.delete(pending)
            db.commit()

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Maximum OTP attempts exceeded. Please register again."
            )

        check_resend_cooldown(pending, now)

        otp = generate_otp()

        pending.otp_hash = hash_otp(otp)
        pending.expires_at = now + timedelta(
            minutes=OTP_EXPIRY_MINUTES
        )
        pending.last_sent_at = now

        # Important: attempts are NOT reset here.

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process OTP resend."
        )

    send_saved_otp(db, email, otp, pending)

    return {
        "message": "A new OTP has been sent to your email."
    }


# LOGIN USER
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

    token = create_auth_token(user)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


# GET CURRENT USER PROFILE
@router.get(
    "/me",
    response_model=UserResponse
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user
