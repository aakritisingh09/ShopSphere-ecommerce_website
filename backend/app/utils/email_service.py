
import os
import re
import smtplib
import logging

from email.message import EmailMessage
from email.utils import formataddr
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

    Returns True when Gmail accepts the message.
    Raises RuntimeError when delivery fails.
    """

    smtp_email = os.getenv("SMTP_EMAIL", "").strip()
    smtp_password = os.getenv("SMTP_APP_PASSWORD", "").strip()

    # Google App Passwords may contain spaces when copied.
    smtp_password = smtp_password.replace(" ", "")

    # Validate SMTP configuration.
    if not smtp_email or not smtp_password:
        logger.error(
            "Gmail SMTP configuration is missing."
        )
        raise RuntimeError(
            "Email service is not configured. "
            "Please configure SMTP_EMAIL and SMTP_APP_PASSWORD."
        )

    # Validate sender email.
    if not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+",
        smtp_email
    ):
        raise ValueError("Invalid SMTP sender email address.")

    # Validate receiver email.
    receiver_email = receiver_email.strip().lower()

    if not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+",
        receiver_email
    ):
        raise ValueError("Invalid receiver email address.")

    # Validate OTP.
    if (
        not isinstance(otp, str)
        or len(otp) != 6
        or not otp.isdigit()
    ):
        raise ValueError("OTP must contain exactly 6 digits.")

    # Prepare email.
    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = formataddr(
        ("ShopSphere", smtp_email)
    )
    message["To"] = receiver_email

    message.set_content(
        f"""Hello,

Your ShopSphere {purpose} OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this code with anyone.

If you did not request this code, please ignore this email.

Regards,
ShopSphere Team
"""
    )

    server = None

    try:
        logger.info(
            "Connecting to Gmail SMTP for %s.",
            purpose
        )

        server = smtplib.SMTP(
            SMTP_HOST,
            SMTP_PORT,
            timeout=SMTP_TIMEOUT
        )

        server.ehlo()
        server.starttls()
        server.ehlo()

        logger.info("Gmail SMTP TLS connection established.")

        server.login(
            smtp_email,
            smtp_password
        )

        logger.info("Gmail SMTP authentication successful.")

        refused_recipients = server.send_message(message)

        if refused_recipients:
            logger.error(
                "Gmail rejected recipient for %s.",
                purpose
            )
            raise RuntimeError(
                "Gmail rejected the recipient address."
            )

        logger.info(
            "%s OTP email accepted by Gmail for delivery.",
            purpose
        )

        return True

    except smtplib.SMTPAuthenticationError as error:
        logger.exception(
            "Gmail SMTP authentication failed."
        )
        raise RuntimeError(
            "Gmail authentication failed. "
            "Check SMTP_EMAIL and SMTP_APP_PASSWORD."
        ) from error

    except smtplib.SMTPRecipientsRefused as error:
        logger.exception(
            "Gmail rejected the recipient address."
        )
        raise RuntimeError(
            "Gmail rejected the recipient email address."
        ) from error

    except smtplib.SMTPException as error:
        logger.exception(
            "Gmail SMTP error during %s delivery.",
            purpose
        )
        raise RuntimeError(
            "Gmail SMTP could not deliver the email."
        ) from error

    except (OSError, TimeoutError) as error:
        logger.exception(
            "Gmail SMTP connection failed."
        )
        raise RuntimeError(
            "Unable to connect to Gmail SMTP. "
            "Check server network connectivity."
        ) from error

    except RuntimeError:
        raise

    except Exception as error:
        logger.exception(
            "Unexpected error while sending %s OTP.",
            purpose
        )
        raise RuntimeError(
            "Unexpected error occurred while sending OTP email."
        ) from error

    finally:
        if server is not None:
            try:
                server.quit()
            except Exception:
                logger.warning(
                    "Unable to close Gmail SMTP connection cleanly."
                )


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
