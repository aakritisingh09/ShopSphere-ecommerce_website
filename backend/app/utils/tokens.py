
import os
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from jose import jwt

load_dotenv()

SECRET_KEY = os.environ.get("SECRET_KEY")

print("SECRET_KEY present:", bool(SECRET_KEY))
print("SECRET_KEY length:", len(SECRET_KEY) if SECRET_KEY else 0)

ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not SECRET_KEY or SECRET_KEY == "replace_this_with_a_long_random_secret":
    raise ValueError("Set a strong SECRET_KEY in your .env file")


def create_access_token(data: dict) -> str:
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# - Generates signed JWT access tokens.
# - Sets a 30-minute expiry by default.
# - Uses the secret key from your .env.
# - Rejects the placeholder secret.