
import os
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_TIMEOUT = 20


def _send_gmail_email(
    receiver_email: str,
    otp: str,
    subject: str,
    purpose: str
) -> bool:
    """
    Send an OTP email through Gmail SMTP.

    Raises an exception if credentials are missing,
    the recipient is rejected, or email delivery fails.
    """

    smtp_email = os.getenv("SMTP_EMAIL", "").strip()
    smtp_password = os.getenv("SMTP_APP_PASSWORD", "").strip()
    
    # Google App Passwords may be copied with spaces.
    smtp_password = smtp_password.replace(" ", "")

    if not smtp_email or not smtp_password:
        raise RuntimeError(
            "Gmail SMTP credentials are missing. "
            "Configure SMTP_EMAIL and SMTP_APP_PASSWORD."
        )

    receiver_email = receiver_email.strip().lower()

    if not receiver_email or "@" not in receiver_email:
        raise ValueError("Invalid receiver email address.")

    if (
        not isinstance(otp, str)
        or len(otp) != 6
        or not otp.isdigit()
    ):
        raise ValueError("OTP must contain exactly 6 digits.")

    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = f"ShopSphere <{smtp_email}>"
    message["To"] = receiver_email

    message.set_content(
        f"""
Hello,

Your ShopSphere {purpose} OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this code with anyone.

If you did not request this code, please ignore this email.

Regards,
ShopSphere Team
"""
    )

    try:
        with smtplib.SMTP(
            SMTP_HOST,
            SMTP_PORT,
            timeout=SMTP_TIMEOUT
        ) as server:

            server.ehlo()
            server.starttls()
            server.ehlo()

            server.login(
                smtp_email,
                smtp_password
            )

            refused_recipients = server.send_message(message)

            if refused_recipients:
                logger.error(
                    "%s OTP email recipient was rejected by Gmail.",
                    purpose
                )
                raise RuntimeError(
                    "Gmail rejected the recipient address."
                )

        logger.info(
            "%s OTP email sent successfully.",
            purpose
        )

        return True

    except (smtplib.SMTPException, OSError) as error:
        logger.exception(
            "%s OTP email delivery failed.",
            purpose
        )

        raise RuntimeError(
            "Unable to send OTP email through Gmail."
        ) from error


def send_otp_email(
    receiver_email: str,
    otp: str
) -> bool:
    """Send registration verification OTP."""

    return _send_gmail_email(
        receiver_email=receiver_email,
        otp=otp,
        subject="ShopSphere - Email Verification OTP",
        purpose="email verification"
    )


def send_password_reset_otp_email(
    receiver_email: str,
    otp: str
) -> bool:
    """Send password reset OTP."""

    return _send_gmail_email(
        receiver_email=receiver_email,
        otp=otp,
        subject="ShopSphere - Password Reset OTP",
        purpose="password reset"
    )
