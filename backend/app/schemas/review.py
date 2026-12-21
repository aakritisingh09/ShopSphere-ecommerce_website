
from typing import Optional
from datetime import datetime

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    field_validator
)


# CREATE REVIEW — Logged-in users
class ReviewCreate(BaseModel):
    product_id: int = Field(gt=0)

    rating: int = Field(
        ge=1,
        le=5
    )

    comment: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                return None

        return value


# REVIEW RESPONSE — Public
class ReviewResponse(BaseModel):
    id: int
    user_id: int
    product_id: int
    rating: int
    comment: Optional[str] = None
    is_verified_purchase: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
