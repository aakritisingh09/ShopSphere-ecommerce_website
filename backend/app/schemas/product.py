
from decimal import Decimal
from typing import Optional

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    field_validator,
)


# CREATE PRODUCT — Admin
class ProductCreate(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    # Original price entered by admin
    price: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    discount_percent: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2
    )

    category: str = Field(
        min_length=2,
        max_length=100
    )

    image_url: Optional[str] = Field(
        default=None,
        max_length=2048
    )

    stock: int = Field(
        default=0,
        ge=0
    )

    emoji: str = Field(
        default="🛍️",
        max_length=30
    )

    color: str = Field(
        default="#ffffff",
        pattern=r"^#[0-9A-Fa-f]{6}$",
        max_length=20
    )

    @field_validator("name", "category")
    @classmethod
    def validate_text_fields(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Must contain at least 2 non-space characters."
            )

        return value

    @field_validator("emoji")
    @classmethod
    def validate_emoji(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Emoji cannot be empty.")

        return value

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                return None

            if not value.startswith(("https://", "http://")):
                raise ValueError(
                    "Image URL must start with http:// or https://"
                )

        return value


# UPDATE PRODUCT — Admin
class ProductUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    # When provided, this is the original price
    price: Optional[Decimal] = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    discount_percent: Optional[Decimal] = Field(
        default=None,
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2
    )

    category: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    image_url: Optional[str] = Field(
        default=None,
        max_length=2048
    )

    stock: Optional[int] = Field(
        default=None,
        ge=0
    )

    is_active: Optional[bool] = None

    emoji: Optional[str] = Field(
        default=None,
        max_length=30
    )

    color: Optional[str] = Field(
        default=None,
        pattern=r"^#[0-9A-Fa-f]{6}$",
        max_length=20
    )

    @field_validator("name", "category")
    @classmethod
    def validate_text_fields(cls, value):
        if value is not None:
            value = value.strip()

            if len(value) < 2:
                raise ValueError(
                    "Must contain at least 2 non-space characters."
                )

        return value

    @field_validator("emoji")
    @classmethod
    def validate_emoji(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError("Emoji cannot be empty.")

        return value

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                return None

            if not value.startswith(("https://", "http://")):
                raise ValueError(
                    "Image URL must start with http:// or https://"
                )

        return value


# PRODUCT RESPONSE — Public
class ProductResponse(BaseModel):

    id: int
    name: str
    description: Optional[str] = None

    price: Decimal
    old_price: Optional[Decimal] = None
    discount_percent: Decimal = Decimal("0")

    category: str
    image_url: Optional[str] = None

    stock: int
    is_active: bool

    emoji: Optional[str] = None
    color: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
