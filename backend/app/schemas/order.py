
from decimal import Decimal
from typing import Literal
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, field_validator


# CREATE ORDER
class OrderCreate(BaseModel):
    shipping_address: str = Field(
        min_length=10,
        max_length=1000
    )

    @field_validator("shipping_address")
    @classmethod
    def validate_shipping_address(cls, value):
        value = value.strip()

        if len(value) < 10:
            raise ValueError("Shipping address must contain at least 10 characters.")

        return value


# ORDER ITEM RESPONSE
class OrderItemResponse(BaseModel):
    id: int
    product_id: int | None = None
    product_name: str
    price: Decimal
    quantity: int
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


# COMPLETE ORDER RESPONSE
class OrderResponse(BaseModel):
    id: int
    total_amount: Decimal
    status: str
    payment_status: str
    payment_method: str | None = None
    shipping_address: str
    created_at: datetime
    
    items: list[OrderItemResponse]
    
    customer_name: str | None=None
    customer_email: str | None=None

    model_config = ConfigDict(from_attributes=True)


# UPDATE ORDER STATUS — Admin
class OrderStatusUpdate(BaseModel):
    status: Literal[
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ]


# RAZORPAY ORDER CREATION RESPONSE
class OrderPaymentResponse(BaseModel):
    order_id: int
    razorpay_order_id: str = Field(min_length=1)
    razorpay_key_id: str = Field(min_length=1)
    amount: int = Field(gt=0)
    currency: Literal["INR"] = "INR"


# RAZORPAY PAYMENT VERIFICATION
class PaymentVerification(BaseModel):
    razorpay_order_id: str = Field(
        min_length=1,
        max_length=100
    )

    razorpay_payment_id: str = Field(
        min_length=1,
        max_length=100
    )

    razorpay_signature: str = Field(
        min_length=64,
        max_length=64,
        pattern=r"^[a-fA-F0-9]{64}$"
    )

    model_config = ConfigDict(str_strip_whitespace=True)
