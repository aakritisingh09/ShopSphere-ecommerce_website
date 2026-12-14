from pydantic import BaseModel, Field, ConfigDict
from decimal import Decimal
from typing import Literal


class OrderCreate(BaseModel):
    shipping_address: str = Field(
        min_length=10,
        max_length=1000
    )


class OrderItemResponse(BaseModel):
    id: int
    product_id: int | None = None
    product_name: str
    price: Decimal
    quantity: int
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    total_amount: Decimal
    status: str
    shipping_address: str
    items: list[OrderItemResponse]

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: Literal[
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ]