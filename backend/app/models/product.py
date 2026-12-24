
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Numeric,
    Boolean,
    DateTime,
    CheckConstraint,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    name = Column(
        String(150),
        nullable=False,
        index=True
    )

    description = Column(
        Text,
        nullable=True
    )

    # Final selling price after discount
    price = Column(
        Numeric(10, 2),
        nullable=False
    )

    # Original price before discount
    old_price = Column(
        Numeric(10, 2),
        nullable=True
    )

    # Admin-selected discount percentage
    discount_percent = Column(
        Numeric(5, 2),
        nullable=False,
        default=0,
        server_default="0"
    )

    category = Column(
        String(100),
        nullable=False,
        index=True
    )

    image_url = Column(
        String(500),
        nullable=True
    )

    stock = Column(
        Integer,
        default=0,
        server_default="0",
        nullable=False
    )

    emoji = Column(
        String(30),
        nullable=True,
        default="🛍️",
        server_default="🛍️"
    )

    color = Column(
        String(20),
        nullable=True,
        default="#ffffff",
        server_default="#ffffff"
    )

    is_active = Column(
        Boolean,
        default=True,
        server_default="true",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    reviews = relationship(
        "ProductReview",
        back_populates="product",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "price >= 0",
            name="check_product_price_nonnegative"
        ),
        CheckConstraint(
            "stock >= 0",
            name="check_product_stock_nonnegative"
        ),
        CheckConstraint(
            "old_price IS NULL OR old_price >= price",
            name="check_product_old_price"
        ),
        CheckConstraint(
            "discount_percent >= 0 AND discount_percent <= 100",
            name="check_product_discount_percent"
        ),
    )
