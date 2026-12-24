
import secrets
import hashlib
import hmac
import os


def generate_otp() -> str:
    """Generate a cryptographically secure 6-digit OTP."""
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_otp(otp: str) -> str:
    """Hash OTP using HMAC-SHA256 and a server-side secret."""

    if not isinstance(otp, str) or len(otp) != 6 or not otp.isdigit():
        raise ValueError("OTP must contain exactly 6 digits.")

    secret = os.getenv("OTP_HASH_SECRET")

    if not secret:
        raise RuntimeError("OTP_HASH_SECRET is missing.")

    return hmac.new(
        secret.encode("utf-8"),
        otp.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


def verify_otp(otp: str, stored_hash: str) -> bool:
    """Verify OTP using constant-time comparison."""

    if not isinstance(otp, str) or len(otp) != 6 or not otp.isdigit():
        return False

    if not isinstance(stored_hash, str):
        return False

    try:
        generated_hash = hash_otp(otp)

        return hmac.compare_digest(
            generated_hash,
            stored_hash
        )

    except (ValueError, RuntimeError):
        return False
