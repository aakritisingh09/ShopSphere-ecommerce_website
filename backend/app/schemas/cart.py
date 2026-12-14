
from pydantic import BaseModel, Field, ConfigDict
from decimal import Decimal


class CartItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int

    model_config = ConfigDict(from_attributes=True)


class CartProductResponse(BaseModel):
    id: int
    name: str
    price: Decimal
    image_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


class CartDetailItem(BaseModel):
    id: int
    product: CartProductResponse
    quantity: int
    subtotal: Decimal


class CartResponse(BaseModel):
    items: list[CartDetailItem]
    total_items: int
    total_price: Decimal
