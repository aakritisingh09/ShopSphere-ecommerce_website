
import os
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from jose import jwt


load_dotenv()


SECRET_KEY = os.getenv("SECRET_KEY")

ALGORITHM = os.getenv("ALGORITHM", "HS256")

try:
    ACCESS_TOKEN_EXPIRE_MINUTES = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
    )
except ValueError as error:
    raise RuntimeError(
        "ACCESS_TOKEN_EXPIRE_MINUTES must be an integer."
    ) from error


if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing from environment variables.")

if SECRET_KEY == "replace_this_with_a_long_random_secret":
    raise RuntimeError("Please configure a strong SECRET_KEY.")

if len(SECRET_KEY) < 32:
    raise RuntimeError("SECRET_KEY must contain at least 32 characters.")

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError("Token expiration must be greater than zero.")

if ALGORITHM != "HS256":
    raise RuntimeError("Unsupported JWT algorithm configuration.")


def create_access_token(data: dict) -> str:
    """Create a signed JWT access token with an expiration time."""

    to_encode = data.copy()

    if "sub" not in to_encode:
        raise ValueError("Token subject (sub) is required.")

    to_encode["sub"] = str(to_encode["sub"])

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({
        "exp": expire,
        "iat": datetime.now(timezone.utc)
    })

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )
