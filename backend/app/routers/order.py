
from decimal import Decimal

from pydantic import BaseModel
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import SQLAlchemyError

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


# ALLOWED ORDER STATUSES
ALLOWED_ORDER_STATUSES = {
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled"
}
class PaymentStatusUpdate(BaseModel):
    payment_status: Literal[
        "pending",
        "paid",
        "failed",
        "refunded"
    ]


# HELPER: RESTORE STOCK
def restore_order_stock(db: Session, order: Order):
    """
    Restore stock for an order.

    Must only be called when transitioning an order
    to cancelled for the first time.
    """

    order_items = (
        db.query(OrderItem)
        .filter(OrderItem.order_id == order.id)
        .order_by(OrderItem.product_id)
        .all()
    )

    for item in order_items:

        if item.product_id is None:
            continue

        product = (
            db.query(Product)
            .filter(Product.id == item.product_id)
            .with_for_update()
            .first()
        )

        if product:
            product.stock += item.quantity


# HELPER: LOAD ORDER WITH ITEMS
def get_order_with_items(db: Session, order_id: int):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order_id)
        .first()
    )


# CHECKOUT — CREATE ORDER FROM CART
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
        # Lock cart rows during checkout.
        cart_items = (
            db.query(CartItem)
            .filter(CartItem.user_id == current_user.id)
            .order_by(CartItem.product_id)
            .with_for_update()
            .all()
        )

        if not cart_items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your cart is empty."
            )

        order_items_data = []
        total_amount = Decimal("0.00")

        # Lock products in a consistent order.
        product_ids = sorted({
            item.product_id for item in cart_items
        })

        products = (
            db.query(Product)
            .filter(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
            .all()
        )

        products_by_id = {
            product.id: product for product in products
        }

        # VALIDATE PRODUCTS AND STOCK
        for cart_item in cart_items:

            product = products_by_id.get(cart_item.product_id)

            if not product or not product.is_active:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="A product in your cart is unavailable."
                )

            if cart_item.quantity <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid cart quantity."
                )

            if product.stock < cart_item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for {product.name}."
                )

            price = Decimal(str(product.price))
            subtotal = price * cart_item.quantity

            total_amount += subtotal

            order_items_data.append({
                "product": product,
                "product_id": product.id,
                "product_name": product.name,
                "price": price,
                "quantity": cart_item.quantity,
                "subtotal": subtotal
            })

        # CREATE ORDER
        new_order = Order(
            user_id=current_user.id,
            total_amount=total_amount,
            shipping_address=order_data.shipping_address,
            status="pending",
            payment_status="pending"
        )

        db.add(new_order)
        db.flush()

        # CREATE ORDER ITEMS AND REDUCE STOCK
        for item in order_items_data:

            new_order_item = OrderItem(
                order_id=new_order.id,
                product_id=item["product_id"],
                product_name=item["product_name"],
                price=item["price"],
                quantity=item["quantity"],
                subtotal=item["subtotal"]
            )

            db.add(new_order_item)

            item["product"].stock -= item["quantity"]

        # CLEAR CART
        db.query(CartItem).filter(
            CartItem.user_id == current_user.id
        ).delete(synchronize_session=False)

        # SAVE EVERYTHING AT ONCE
        db.commit()

        return get_order_with_items(db, new_order.id)

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while placing your order."
        )

# ADMIN — UPDATE PAYMENT STATUS
@router.patch(
    "/{order_id}/payment-status",
    response_model=OrderResponse
)
def update_payment_status(
    order_id: int,
    payment_data: PaymentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    try:
        order = (
            db.query(Order)
            .filter(Order.id == order_id)
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found."
            )

        new_payment_status = payment_data.payment_status

        # Prevent changing a refunded payment back to another status.
        if order.payment_status == "refunded":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A refunded payment cannot be modified."
            )

        order.payment_status = new_payment_status

        db.commit()

        return get_order_with_items(db, order_id)

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()

        print("ADMIN PAYMENT STATUS ERROR:", repr(exc))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while updating payment status."
        )


# GET ALL ORDERS — CURRENT USER
@router.get(
    "/my-orders",
    response_model=list[OrderResponse]
)
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    return orders


# GET SINGLE ORDER — OWNER ONLY
@router.get(
    "/{order_id}",
    response_model=OrderResponse
)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(
            Order.id == order_id,
            Order.user_id == current_user.id
        )
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found."
        )

    return order


# CANCEL ORDER — OWNER ONLY
@router.patch(
    "/{order_id}/cancel",
    response_model=OrderResponse
)
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        order = (
            db.query(Order)
            .filter(
                Order.id == order_id,
                Order.user_id == current_user.id
            )
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found."
            )

        if order.status == "cancelled":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order is already cancelled."
            )

        if order.status != "pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only pending orders can be cancelled."
            )

        # Do not silently cancel an already-paid order.
        if order.payment_status == "paid":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Paid orders require payment refund processing before cancellation."
            )

        restore_order_stock(db, order)

        order.status = "cancelled"

        db.commit()

        return get_order_with_items(db, order_id)

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while cancelling the order."
        )


# ADMIN — UPDATE ORDER STATUS
@router.patch(
    "/{order_id}/status",
    response_model=OrderResponse
)
def update_order_status(
    order_id: int,
    status_data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    try:
        order = (
            db.query(Order)
            .filter(Order.id == order_id)
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found."
            )

        new_status = status_data.status.strip().lower()

        if new_status not in ALLOWED_ORDER_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid order status."
            )

        if order.status == "cancelled":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A cancelled order cannot be modified."
            )

        if order.status == "delivered":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A delivered order cannot be modified."
            )

        if new_status == "cancelled":

            if order.payment_status == "paid":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Paid orders require refund processing before cancellation."
                )

            restore_order_stock(db, order)

        order.status = new_status

        db.commit()

        return get_order_with_items(db, order_id)

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()
        
        print("\n========== ADMIN ORDER STATUS ERROR ==========")
        print(repr(exc))
        print("=============================================\n")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while updating order status."
        )


# ADMIN — GET ALL CUSTOMER ORDERS
@router.get(
    "/admin/all",
    response_model=list[OrderResponse]
)
def get_all_orders(
    order_status: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.user)
        )
    )

    # OPTIONAL STATUS FILTER
    if order_status:
        order_status = order_status.strip().lower()

        if order_status not in ALLOWED_ORDER_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid order status."
            )

        query = query.filter(
            Order.status == order_status
        )

    # FETCH ALL ORDERS
    orders = (
        query
        .order_by(Order.created_at.desc())
        .all()
    )

    # FORMAT RESPONSE
    return [
        OrderResponse(
            id=order.id,
            total_amount=order.total_amount,
            status=order.status,
            payment_status=order.payment_status,
            payment_method=order.payment_method,
            shipping_address=order.shipping_address,
            created_at=order.created_at,
            items=order.items,
            customer_name=(
                order.user.full_name
                if order.user else None
            ),
            customer_email=(
                order.user.email
                if order.user else None
            )
        )
        for order in orders
    ]
