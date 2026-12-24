
from decimal import Decimal, ROUND_HALF_UP
from typing import List, Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.product import Product
from app.models.user import User

from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
)

from app.utils.dependencies import require_admin


router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


# CALCULATE PRODUCT PRICE
def calculate_product_price(
    original_price: Decimal,
    discount_percent: Decimal
):
    discount_amount = (
        original_price * discount_percent / Decimal("100")
    )

    selling_price = (
        original_price - discount_amount
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    return selling_price


# CREATE PRODUCT — Admin only
@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED
)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    data = product_data.model_dump()

    original_price = data.pop("price")
    discount_percent = data.pop("discount_percent")

    selling_price = calculate_product_price(
        original_price,
        discount_percent
    )

    new_product = Product(
        **data,
        price=selling_price,
        old_price=(
            original_price
            if discount_percent > 0
            else None
        ),
        discount_percent=discount_percent
    )

    try:
        db.add(new_product)
        db.commit()
        db.refresh(new_product)

        return new_product

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create product."
        )


# GET ALL PRODUCTS — Public
@router.get(
    "/",
    response_model=List[ProductResponse]
)
def get_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Product).filter(
        Product.is_active.is_(True)
    )

    if category and category.strip():
        query = query.filter(
            Product.category.ilike(
                f"%{category.strip()}%"
            )
        )

    if search and search.strip():
        query = query.filter(
            Product.name.ilike(
                f"%{search.strip()}%"
            )
        )

    return (
        query
        .order_by(Product.id.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )


# GET SINGLE PRODUCT — Public
@router.get(
    "/{product_id}",
    response_model=ProductResponse
)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = (
        db.query(Product)
        .filter(
            Product.id == product_id,
            Product.is_active.is_(True)
        )
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found."
        )

    return product


# UPDATE PRODUCT — Admin only
@router.put(
    "/{product_id}",
    response_model=ProductResponse
)
def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    product = (
        db.query(Product)
        .filter(Product.id == product_id)
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found."
        )

    updates = product_data.model_dump(
        exclude_unset=True
    )

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No product fields provided for update."
        )

    # Pricing is recalculated only if price or discount changes.
    price_was_sent = "price" in updates
    discount_was_sent = "discount_percent" in updates

    if price_was_sent or discount_was_sent:

        if price_was_sent:
            original_price = updates.pop("price")

            if original_price is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Original price cannot be empty."
                )

        else:
            original_price = (
                product.old_price
                if product.discount_percent > 0
                and product.old_price is not None
                else product.price
            )

        if discount_was_sent:
            discount_percent = updates.pop("discount_percent")

            if discount_percent is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Discount percentage cannot be empty."
                )

        else:
            discount_percent = product.discount_percent

        selling_price = calculate_product_price(
            original_price,
            discount_percent
        )

        product.price = selling_price

        product.old_price = (
            original_price
            if discount_percent > 0
            else None
        )

        product.discount_percent = discount_percent

    try:
        for field, value in updates.items():
            setattr(product, field, value)

        db.commit()
        db.refresh(product)

        return product

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update product."
        )


# DELETE PRODUCT — Admin only (Soft Delete)
@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    product = (
        db.query(Product)
        .filter(Product.id == product_id)
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found."
        )

    if not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product is already inactive."
        )

    try:
        product.is_active = False

        db.commit()

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete product."
        )

    return None
