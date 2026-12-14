
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.cart import (
    CartItemCreate,
    CartItemUpdate,
    CartResponse,
    CartDetailItem,
    CartProductResponse
)
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/cart", tags=["Shopping Cart"])


# ADD PRODUCT TO CART
@router.post("/add", status_code=status.HTTP_201_CREATED)
def add_to_cart(
    item_data: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == item_data.product_id,
        Product.is_active.is_(True)
    ).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if product.stock < item_data.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    cart_item = db.query(CartItem).filter(
        CartItem.user_id == current_user.id,
        CartItem.product_id == product.id
    ).first()

    if cart_item:
        new_quantity = cart_item.quantity + item_data.quantity

        if new_quantity > product.stock:
            raise HTTPException(status_code=400, detail="Insufficient stock")

        cart_item.quantity = new_quantity
    else:
        cart_item = CartItem(
            user_id=current_user.id,
            product_id=product.id,
            quantity=item_data.quantity
        )
        db.add(cart_item)

    db.commit()
    db.refresh(cart_item)

    return {
        "message": "Product added to cart successfully",
        "cart_item_id": cart_item.id,
        "quantity": cart_item.quantity
    }


# VIEW CART
@router.get("/", response_model=CartResponse)
def view_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cart_items = (
        db.query(CartItem)
        .options(joinedload(CartItem.product))
        .filter(CartItem.user_id == current_user.id)
        .all()
    )

    items = []
    total_price = 0
    total_items = 0

    for item in cart_items:
        if not item.product or not item.product.is_active:
            continue

        subtotal = item.product.price * item.quantity
        total_price += subtotal
        total_items += item.quantity

        items.append({
            "id": item.id,
            "product": item.product,
            "quantity": item.quantity,
            "subtotal": subtotal
        })

    return {
        "items": items,
        "total_items": total_items,
        "total_price": total_price
    }


# UPDATE CART ITEM QUANTITY
@router.put("/update/{cart_item_id}")
def update_cart_item(
    cart_item_id: int,
    item_data: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cart_item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == current_user.id
    ).first()

    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    product = db.query(Product).filter(
        Product.id == cart_item.product_id,
        Product.is_active.is_(True)
    ).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not available")

    if item_data.quantity > product.stock:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    cart_item.quantity = item_data.quantity
    db.commit()

    return {
        "message": "Cart quantity updated successfully",
        "quantity": cart_item.quantity
    }


# REMOVE ITEM FROM CART
@router.delete("/remove/{cart_item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_cart_item(
    cart_item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cart_item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == current_user.id
    ).first()

    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    db.delete(cart_item)
    db.commit()

    return None


# CLEAR ENTIRE CART
@router.delete("/clear", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(CartItem).filter(
        CartItem.user_id == current_user.id
    ).delete(synchronize_session=False)

    db.commit()
    return None
