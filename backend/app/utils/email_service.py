
import os
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def _send_gmail_email(receiver_email: str, otp: str, subject: str, purpose: str) -> None:
    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = os.getenv("SMTP_APP_PASSWORD")

    if not smtp_email or not smtp_password:
        raise RuntimeError("Gmail SMTP credentials are missing.")

    if not receiver_email or "@" not in receiver_email:
        raise ValueError("Invalid receiver email address.")

    if not isinstance(otp, str) or len(otp) != 6 or not otp.isdigit():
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

Regards,
ShopSphere Team
"""
    )

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=20) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_email, smtp_password)
            server.send_message(message)

        logger.info("%s OTP email sent successfully.", purpose)

    except (smtplib.SMTPException, OSError) as error:
        logger.exception("%s OTP email delivery failed.", purpose)
        raise RuntimeError("Unable to send OTP email through Gmail.") from error


def send_otp_email(receiver_email: str, otp: str) -> None:
    """Send registration verification OTP using Gmail."""
    _send_gmail_email(
        receiver_email,
        otp,
        "ShopSphere - Email Verification OTP",
        "email verification"
    )


def send_password_reset_otp_email(receiver_email: str, otp: str) -> None:
    """Send password reset OTP using Gmail."""
    _send_gmail_email(
        receiver_email,
        otp,
        "ShopSphere - Password Reset OTP",
        "password reset"
    )
