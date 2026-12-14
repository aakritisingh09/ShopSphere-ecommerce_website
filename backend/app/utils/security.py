
import hashlib
import secrets
import hmac


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        600000
    )

    return f"{salt.hex()}${password_hash.hex()}"


def verify_password(plain_password: str, stored_password: str) -> bool:
    try:
        salt_hex, stored_hash = stored_password.split("$")

        salt = bytes.fromhex(salt_hex)

        calculated_hash = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt,
            600000
        )

        return hmac.compare_digest(
            calculated_hash.hex(),
            stored_hash
        )

    except (ValueError, TypeError):
        return False
