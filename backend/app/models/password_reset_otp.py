
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    CheckConstraint
)
from sqlalchemy.sql import func

from app.database import Base


class PasswordResetOTP(Base):
    __tablename__ = "password_reset_otps"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    email = Column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    otp_hash = Column(
        String(255),
        nullable=False
    )

    expires_at = Column(
        DateTime(timezone=True),
        nullable=False
    )

    verified_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    reset_token_hash = Column(
        String(64),
        nullable=True,
        unique=True
    )

    attempts = Column(
        Integer,
        default=0,
        nullable=False
    )

    last_sent_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "attempts >= 0",
            name="check_password_reset_attempts_nonnegative"
        ),
    )
