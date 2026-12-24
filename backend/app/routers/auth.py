
import os
import logging
import requests

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"


def send_otp_email(receiver_email: str, otp: str) -> None:

    api_key = os.getenv("RESEND_API_KEY")
    sender_email = os.getenv(
        "EMAIL_FROM",
        "ShopSphere <onboarding@resend.dev>"
    )

    if not api_key:
        raise RuntimeError("RESEND_API_KEY is missing.")

    if not receiver_email or "@" not in receiver_email:
        raise ValueError("Invalid receiver email.")

    if not isinstance(otp, str) or len(otp) != 6 or not otp.isdigit():
        raise ValueError("OTP must contain exactly 6 digits.")

    payload = {
        "from": sender_email,
        "to": [receiver_email],
        "subject": "ShopSphere - Email Verification OTP",
        "text": f"""
Hello,

Thank you for registering with ShopSphere!

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this code with anyone.

Regards,
ShopSphere Team
"""
    }

    try:
        response = requests.post(
            RESEND_API_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            },
            json=payload,
            timeout=20
        )

        if response.status_code not in (200, 201):
            logger.error(
                "Resend API error: status=%s response=%s",
                response.status_code,
                response.text
            )
            raise RuntimeError("Unable to send verification email.")

        logger.info("Registration verification email accepted by Resend.")

    except requests.RequestException:
        logger.exception("Resend API connection failed.")
        raise RuntimeError("Unable to connect to email provider.")
