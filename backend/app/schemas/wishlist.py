
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


# PRODUCT DETAILS INSIDE WISHLIST
class WishlistProductResponse(BaseModel):
    id: int
    name: str
    price: Decimal
    image_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


# INDIVIDUAL WISHLIST ITEM
class WishlistItemResponse(BaseModel):
    id: int
    product: WishlistProductResponse

    model_config = ConfigDict(from_attributes=True)


# COMPLETE WISHLIST RESPONSE
class WishlistResponse(BaseModel):
    items: list[WishlistItemResponse]
    total_items: int = Field(ge=0)

    model_config = ConfigDict(from_attributes=True)
