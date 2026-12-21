
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict


# ADD PRODUCT TO CART
class CartItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1, le=100)


# UPDATE CART QUANTITY
class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=100)


# BASIC CART ITEM RESPONSE
class CartItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int

    model_config = ConfigDict(from_attributes=True)


# PRODUCT DETAILS INSIDE CART
class CartProductResponse(BaseModel):
    id: int
    name: str
    price: Decimal
    image_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


# INDIVIDUAL CART ITEM WITH SUBTOTAL
class CartDetailItem(BaseModel):
    id: int
    product: CartProductResponse
    quantity: int
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


# COMPLETE CART RESPONSE
class CartResponse(BaseModel):
    items: list[CartDetailItem]
    total_items: int
    total_price: Decimal

    model_config = ConfigDict(from_attributes=True)
