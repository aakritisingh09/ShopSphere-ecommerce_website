
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import get_db
from app.models.review import ProductReview
from app.models.product import Product
from app.models.user import User
from app.models.order import Order, OrderItem
from app.schemas.review import ReviewCreate, ReviewResponse
from app.utils.dependencies import get_current_user


router = APIRouter(
    prefix="/reviews",
    tags=["Product Reviews"]
)


# GET ALL REVIEWS FOR A PRODUCT — Public
@router.get(
    "/product/{product_id}",
    response_model=List[ReviewResponse]
)
def get_product_reviews(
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

    reviews = (
        db.query(ProductReview)
        .filter(
            ProductReview.product_id == product_id
        )
        .order_by(ProductReview.created_at.desc())
        .all()
    )

    return reviews


# SUBMIT REVIEW — Logged-in users only
@router.post(
    "/",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED
)
def create_review(
    review_data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check whether product exists and is active
    product = (
        db.query(Product)
        .filter(
            Product.id == review_data.product_id,
            Product.is_active.is_(True)
        )
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found."
        )

    # Prevent duplicate reviews
    existing_review = (
        db.query(ProductReview)
        .filter(
            ProductReview.user_id == current_user.id,
            ProductReview.product_id == review_data.product_id
        )
        .first()
    )

    if existing_review:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this product."
        )

    # Verify successful purchase
    purchase = (
        db.query(OrderItem.id)
        .join(
            Order,
            OrderItem.order_id == Order.id
        )
        .filter(
            Order.user_id == current_user.id,
            OrderItem.product_id == review_data.product_id,
            Order.payment_status == "paid",
            Order.status != "cancelled"
        )
        .first()
    )

    new_review = ProductReview(
        user_id=current_user.id,
        product_id=review_data.product_id,
        rating=review_data.rating,
        comment=review_data.comment,
        is_verified_purchase=(purchase is not None)
    )

    try:
        db.add(new_review)
        db.commit()
        db.refresh(new_review)

        return new_review

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this product."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while submitting review."
        )


# DELETE OWN REVIEW — Logged-in users only
@router.delete(
    "/{review_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    review = (
        db.query(ProductReview)
        .filter(
            ProductReview.id == review_id,
            ProductReview.user_id == current_user.id
        )
        .first()
    )

    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found."
        )

    try:
        db.delete(review)
        db.commit()

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while deleting review."
        )

    return None
