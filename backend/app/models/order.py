
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    ForeignKey,
    DateTime,
    Text,
    CheckConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    total_amount = Column(
        Numeric(10, 2),
        nullable=False
    )

    status = Column(
        String(30),
        default="pending",
        server_default="pending",
        nullable=False
    )

    shipping_address = Column(
        Text,
        nullable=False
    )

    payment_status = Column(
        String(30),
        default="pending",
        server_default="pending",
        nullable=False
    )

    payment_method = Column(
        String(30),
        nullable=True
    )

    razorpay_order_id = Column(
        String(100),
        unique=True,
        nullable=True,
        index=True
    )

    razorpay_payment_id = Column(
        String(100),
        unique=True,
        nullable=True,
        index=True
    )

    razorpay_signature = Column(
        String(255),
        nullable=True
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

    # Relationship with User
    user = relationship(
        "User",
        back_populates="orders"
    )

    # Relationship with OrderItem
    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "total_amount >= 0",
            name="check_order_total_nonnegative"
        ),
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False
    )

    product_id = Column(
        Integer,
        ForeignKey("products.id", ondelete="SET NULL"),
        nullable=True
    )

    product_name = Column(
        String(150),
        nullable=False
    )

    price = Column(
        Numeric(10, 2),
        nullable=False
    )

    quantity = Column(
        Integer,
        nullable=False
    )

    subtotal = Column(
        Numeric(10, 2),
        nullable=False
    )

    # Relationship with Order
    order = relationship(
        "Order",
        back_populates="items"
    )

    # Relationship with Product
    product = relationship(
        "Product"
    )

    __table_args__ = (
        CheckConstraint(
            "price >= 0",
            name="check_order_item_price_nonnegative"
        ),
        CheckConstraint(
            "quantity > 0",
            name="check_order_item_quantity_positive"
        ),
        CheckConstraint(
            "subtotal >= 0",
            name="check_order_item_subtotal_nonnegative"
        ),
    )
