
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.order import Order, OrderItem
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate
)
from app.utils.dependencies import get_current_user, require_admin


router = APIRouter(
    prefix="/orders",
    tags=["Orders"]
)


# Checkout: Create an order from the user's cart
@router.post(
    "/checkout",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED
)
def checkout(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        cart_items = db.query(CartItem).filter(
            CartItem.user_id == current_user.id
        ).all()

        if not cart_items:
            raise HTTPException(
                status_code=400,
                detail="Your cart is empty"
            )

        order_items_data = []
        total_amount = Decimal("0.00")

        for cart_item in cart_items:
            product = db.query(Product).filter(
                Product.id == cart_item.product_id
            ).with_for_update().first()

            if not product or not product.is_active:
                raise HTTPException(
                    status_code=400,
                    detail="A product in your cart is unavailable"
                )

            if product.stock < cart_item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {product.name}"
                )

            price = Decimal(str(product.price))
            subtotal = price * cart_item.quantity
            total_amount += subtotal

            order_items_data.append({
                "product_id": product.id,
                "product_name": product.name,
                "price": price,
                "quantity": cart_item.quantity,
                "subtotal": subtotal,
                "product": product
            })

        new_order = Order(
            user_id=current_user.id,
            total_amount=total_amount,
            shipping_address=order_data.shipping_address,
            status="pending"
        )

        db.add(new_order)
        db.flush()

        for item in order_items_data:
            db.add(OrderItem(
                order_id=new_order.id,
                product_id=item["product_id"],
                product_name=item["product_name"],
                price=item["price"],
                quantity=item["quantity"],
                subtotal=item["subtotal"]
            ))

            item["product"].stock -= item["quantity"]

        db.query(CartItem).filter(
            CartItem.user_id == current_user.id
        ).delete(synchronize_session=False)

        db.commit()

        created_order = db.query(Order).options(
            joinedload(Order.items)
        ).filter(
            Order.id == new_order.id
        ).first()

        return created_order

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not place your order"
        )


# Get all orders belonging to the logged-in user
@router.get("/my-orders", response_model=list[OrderResponse])
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Order).options(
        joinedload(Order.items)
    ).filter(
        Order.user_id == current_user.id
    ).order_by(
        Order.created_at.desc()
    ).all()


# Get a specific order
@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = db.query(Order).options(
        joinedload(Order.items)
    ).filter(
        Order.id == order_id,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return order


# Cancel an order before shipment
@router.patch("/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        order = db.query(Order).options(
            joinedload(Order.items)
        ).filter(
            Order.id == order_id,
            Order.user_id == current_user.id
        ).with_for_update().first()

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Order not found"
            )

        if order.status != "pending":
            raise HTTPException(
                status_code=400,
                detail="Only pending orders can be cancelled"
            )

        for item in order.items:
            if item.product_id is not None:
                product = db.query(Product).filter(
                    Product.id == item.product_id
                ).with_for_update().first()

                if product:
                    product.stock += item.quantity

        order.status = "cancelled"
        db.commit()

        return db.query(Order).options(
            joinedload(Order.items)
        ).filter(Order.id == order_id).first()

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not cancel the order"
        )


# Admin: Update order status
@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    order = db.query(Order).options(
        joinedload(Order.items)
    ).filter(Order.id == order_id).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    order.status = status_data.status
    db.commit()

    return db.query(Order).options(
        joinedload(Order.items)
    ).filter(Order.id == order_id).first()
