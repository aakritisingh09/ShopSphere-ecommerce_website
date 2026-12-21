
import hashlib
import secrets
import hmac


# Password hashing configuration
HASH_ALGORITHM = "sha256"
ITERATIONS = 600_000
SALT_LENGTH = 16


def hash_password(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256."""

    if not isinstance(password, str) or not password:
        raise ValueError("Password must be a non-empty string.")

    salt = secrets.token_bytes(SALT_LENGTH)

    password_hash = hashlib.pbkdf2_hmac(
        HASH_ALGORITHM,
        password.encode("utf-8"),
        salt,
        ITERATIONS
    )

    return f"{salt.hex()}${password_hash.hex()}"


def verify_password(
    plain_password: str,
    stored_password: str
) -> bool:
    """Verify a password against its stored hash."""

    if not isinstance(plain_password, str):
        return False

    if not isinstance(stored_password, str):
        return False

    try:
        salt_hex, stored_hash = stored_password.split("$")

        salt = bytes.fromhex(salt_hex)
        expected_hash = bytes.fromhex(stored_hash)

        if len(salt) != SALT_LENGTH or len(expected_hash) != 32:
            return False

        calculated_hash = hashlib.pbkdf2_hmac(
            HASH_ALGORITHM,
            plain_password.encode("utf-8"),
            salt,
            ITERATIONS
        )

        return hmac.compare_digest(
            calculated_hash,
            expected_hash
        )

    except (ValueError, TypeError):
        return False
