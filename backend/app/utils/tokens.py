
import os
import logging

from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from jose import jwt

load_dotenv()

logger = logging.getLogger(__name__)


# =========================================================
# JWT CONFIGURATION
# =========================================================

SECRET_KEY = os.getenv("SECRET_KEY", "").strip()

ALGORITHM = os.getenv("ALGORITHM", "HS256").strip().upper()

try:
    ACCESS_TOKEN_EXPIRE_MINUTES = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30").strip()
    )
except (ValueError, AttributeError) as error:
    raise RuntimeError(
        "ACCESS_TOKEN_EXPIRE_MINUTES must be a valid integer."
    ) from error


# =========================================================
# CONFIGURATION VALIDATION
# =========================================================

if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY is missing. Configure it in your environment."
    )

if len(SECRET_KEY) < 32:
    raise RuntimeError(
        "SECRET_KEY must contain at least 32 characters."
    )

if SECRET_KEY == "replace_this_with_a_long_random_secret":
    raise RuntimeError(
        "The default SECRET_KEY is not allowed. Configure a secure secret."
    )

if ALGORITHM != "HS256":
    raise RuntimeError(
        "Unsupported JWT algorithm. Only HS256 is configured."
    )

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError(
        "ACCESS_TOKEN_EXPIRE_MINUTES must be greater than zero."
    )


# =========================================================
# CREATE ACCESS TOKEN
# =========================================================

def create_access_token(data: dict) -> str:
    """
    Create a signed JWT access token.

    Required:
        sub: User ID

    Optional:
        role: User role

    Returns:
        Encoded JWT access token.
    """

    if not isinstance(data, dict):
        raise ValueError("Token data must be a dictionary.")

    to_encode = data.copy()

    subject = to_encode.get("sub")

    if subject is None:
        raise ValueError("Token subject (sub) is required.")

    subject = str(subject).strip()

    if not subject.isdigit():
        raise ValueError("Token subject must be a valid user ID.")

    to_encode["sub"] = subject

    now = datetime.now(timezone.utc)

    expire = now + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({
        "iat": now,
        "exp": expire
    })

    try:
        encoded_jwt = jwt.encode(
            to_encode,
            SECRET_KEY,
            algorithm=ALGORITHM
        )

        return encoded_jwt

    except Exception:
        logger.exception("JWT access token creation failed.")
        raise
