
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    # Primary Key
    id = Column(
        Integer,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    # Customer Name
    full_name = Column(
        String(100),
        nullable=False
    )

    # Unique Email
    email = Column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    # Hashed Password
    hashed_password = Column(
        String(255),
        nullable=False
    )

    # User Role: user / admin
    role = Column(
        String(20),
        default="user",
        server_default="user",
        nullable=False
    )

    # Account Status
    is_active = Column(
        Boolean,
        default=True,
        server_default="true",
        nullable=False
    )

    # Account Creation Timestamp
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    # All orders placed by this user
    orders = relationship(
        "Order",
        back_populates="user"
    )

    # All reviews submitted by this user
    reviews = relationship(
        "ProductReview",
        back_populates="user",
        cascade="all, delete-orphan"
    )
    # ALL chatbot conversations belonging to this user
    chat_conversations = relationship(
    "ChatConversation",
    back_populates="user",
    cascade="all, delete-orphan"
    )
