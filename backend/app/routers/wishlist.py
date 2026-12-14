
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.wishlist import WishlistItem
from app.models.product import Product
from app.models.user import User
from app.schemas.wishlist import WishlistResponse
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


# ADD PRODUCT TO WISHLIST
@router.post("/add/{product_id}", status_code=status.HTTP_201_CREATED)
def add_to_wishlist(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.is_active.is_(True)
    ).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    existing_item = db.query(WishlistItem).filter(
        WishlistItem.user_id == current_user.id,
        WishlistItem.product_id == product_id
    ).first()

    if existing_item:
        raise HTTPException(status_code=409, detail="Product already in wishlist")

    item = WishlistItem(
        user_id=current_user.id,
        product_id=product_id
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return {
        "message": "Product added to wishlist",
        "wishlist_item_id": item.id
    }


# VIEW WISHLIST
@router.get("/", response_model=WishlistResponse)
def view_wishlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    items = (
        db.query(WishlistItem)
        .options(joinedload(WishlistItem.product))
        .filter(WishlistItem.user_id == current_user.id)
        .all()
    )

    valid_items = [
        item for item in items
        if item.product and item.product.is_active
    ]

    return {
        "items": valid_items,
        "total_items": len(valid_items)
    }


# REMOVE PRODUCT FROM WISHLIST
@router.delete("/remove/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_wishlist(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    item = db.query(WishlistItem).filter(
        WishlistItem.user_id == current_user.id,
        WishlistItem.product_id == product_id
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Wishlist item not found")

    db.delete(item)
    db.commit()

    return None


# CLEAR WISHLIST
@router.delete("/clear", status_code=status.HTTP_204_NO_CONTENT)
def clear_wishlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(WishlistItem).filter(
        WishlistItem.user_id == current_user.id
    ).delete(synchronize_session=False)

    db.commit()
    return None
