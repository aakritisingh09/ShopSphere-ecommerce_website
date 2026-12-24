
import os
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def send_password_reset_otp_email(receiver_email: str, otp: str) -> None:
    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = os.getenv("SMTP_APP_PASSWORD")

    if not smtp_email or not smtp_password:
        raise RuntimeError("SMTP credentials are missing.")

    if not receiver_email or "@" not in receiver_email:
        raise ValueError("Invalid receiver email address.")

    if not isinstance(otp, str) or len(otp) != 6 or not otp.isdigit():
        raise ValueError("OTP must contain exactly 6 digits.")

    message = EmailMessage()
    message["Subject"] = "ShopSphere - Password Reset OTP"
    message["From"] = smtp_email
    message["To"] = receiver_email

    message.set_content(
        f"""
Hello,

We received a request to reset your ShopSphere password.

Your password reset OTP is:

{otp}

This OTP is valid for 5 minutes.

If you did not request a password reset, please ignore this email.

Please do not share this OTP with anyone.

Regards,
ShopSphere Team
"""
    )

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_email, smtp_password)
            server.send_message(message)

        logger.info("Password reset OTP email sent.")

    except (smtplib.SMTPException, OSError) as error:
        logger.exception("Password reset email delivery failed.")
        raise RuntimeError("Unable to send password reset email.") from error
