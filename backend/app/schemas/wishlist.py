
from pydantic import BaseModel, ConfigDict
from decimal import Decimal


class WishlistProductResponse(BaseModel):
    id: int
    name: str
    price: Decimal
    image_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


class WishlistItemResponse(BaseModel):
    id: int
    product: WishlistProductResponse

    model_config = ConfigDict(from_attributes=True)


class WishlistResponse(BaseModel):
    items: list[WishlistItemResponse]
    total_items: int
