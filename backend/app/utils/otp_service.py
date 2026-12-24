
import os
import secrets
import hashlib
import hmac
import logging

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def _get_otp_secret() -> bytes:
    """
    Load the OTP hashing secret.

    The same secret must be configured across deployments
    and must not change while OTP records are active.
    """

    secret = os.getenv("OTP_HASH_SECRET", "").strip()

    if not secret:
        logger.error("OTP_HASH_SECRET is not configured.")

        raise RuntimeError(
            "OTP hashing configuration is missing."
        )

    if len(secret) < 32:
        raise RuntimeError(
            "OTP_HASH_SECRET must contain at least 32 characters."
        )

    return secret.encode("utf-8")


def generate_otp() -> str:
    """
    Generate a cryptographically secure 6-digit OTP.
    """

    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(otp: str) -> str:
    """
    Hash OTP using HMAC-SHA256 and a server-side secret.
    """

    if (
        not isinstance(otp, str)
        or len(otp) != 6
        or not otp.isdigit()
    ):
        raise ValueError(
            "OTP must contain exactly 6 digits."
        )

    secret = _get_otp_secret()

    return hmac.new(
        secret,
        otp.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def verify_otp(
    otp: str,
    stored_hash: str
) -> bool:
    """
    Verify OTP using constant-time comparison.
    """

    if (
        not isinstance(otp, str)
        or len(otp) != 6
        or not otp.isdigit()
    ):
        return False

    if (
        not isinstance(stored_hash, str)
        or len(stored_hash) != 64
    ):
        return False

    try:
        generated_hash = hash_otp(otp)

        return hmac.compare_digest(
            generated_hash,
            stored_hash
        )

    except (ValueError, RuntimeError):
        logger.exception(
            "OTP verification failed due to configuration or validation error."
        )

        return False
