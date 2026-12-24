
import os
import smtplib
import logging

from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

SMTP_EMAIL = os.getenv("SMTP_EMAIL")
SMTP_APP_PASSWORD = os.getenv("SMTP_APP_PASSWORD")


def send_otp_email(receiver_email: str, otp: str) -> None:

    if not SMTP_EMAIL or not SMTP_APP_PASSWORD:
        logger.error("SMTP credentials are missing.")
        raise RuntimeError("SMTP credentials are missing.")

    if not receiver_email or "@" not in receiver_email:
        raise ValueError("Invalid receiver email address.")

    if not otp or not otp.isdigit() or len(otp) != 6:
        raise ValueError("OTP must contain exactly 6 digits.")

    message = EmailMessage()
    message["Subject"] = "ShopSphere - Email Verification OTP"
    message["From"] = SMTP_EMAIL
    message["To"] = receiver_email

    message.set_content(f"""
Hello,

Thank you for registering with ShopSphere!

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this code with anyone.

Regards,
ShopSphere Team
""")

    try:
        with smtplib.SMTP(
            "smtp.gmail.com",
            587,
            timeout=20
        ) as server:

            server.ehlo()
            server.starttls()
            server.ehlo()

            server.login(
                SMTP_EMAIL.strip(),
                SMTP_APP_PASSWORD.replace(" ", "")
            )

            server.send_message(message)

        logger.info("Verification email sent successfully.")

    except smtplib.SMTPAuthenticationError:
        logger.exception("Gmail SMTP authentication failed.")
        raise RuntimeError("Gmail SMTP authentication failed.")

    except Exception:
        logger.exception("Failed to send verification email.")
        raise RuntimeError("Unable to send verification email.")
