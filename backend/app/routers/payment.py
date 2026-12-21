
import os
import uuid
from decimal import Decimal, ROUND_HALF_UP

import razorpay

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.models.order import Order, OrderItem
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/payments", tags=["Payments"])

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET")


def get_razorpay_client():
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=503,
            detail="Razorpay credentials are not configured."
        )

    return razorpay.Client(
        auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
    )


def build_shipping_address(shipping):
    if isinstance(shipping, dict):
        fields = [
            shipping.get("full_name"),
            shipping.get("phone"),
            shipping.get("house"),
            shipping.get("street"),
            shipping.get("landmark"),
            shipping.get("city"),
            shipping.get("state"),
            f"PIN: {shipping.get('pincode')}" if shipping.get("pincode") else None,
            (
                f"Delivery instructions: {shipping.get('instructions')}"
                if shipping.get("instructions") else None
            )
        ]

        address = ", ".join(
            str(value).strip()
            for value in fields
            if value and str(value).strip()
        )

    elif isinstance(shipping, str):
        address = shipping.strip()

    else:
        raise HTTPException(400, "Invalid shipping information.")

    if not 10 <= len(address) <= 1000:
        raise HTTPException(400, "Invalid shipping address length.")

    return address


@router.post("/create-order")
def create_payment_order(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        shipping_address = build_shipping_address(
            payload.get("shipping")
        )

        cart_items = (
            db.query(CartItem)
            .filter(CartItem.user_id == current_user.id)
            .order_by(CartItem.product_id)
            .with_for_update()
            .all()
        )

        if not cart_items:
            raise HTTPException(400, "Your cart is empty.")

        product_ids = sorted({item.product_id for item in cart_items})

        products = (
            db.query(Product)
            .filter(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
            .all()
        )

        products_by_id = {product.id: product for product in products}

        total_amount = Decimal("0.00")
        order_items_data = []

        for cart_item in cart_items:
            product = products_by_id.get(cart_item.product_id)

            if not product or not product.is_active:
                raise HTTPException(400, "A product in your cart is unavailable.")

            if cart_item.quantity <= 0:
                raise HTTPException(400, "Invalid cart quantity.")

            if product.stock < cart_item.quantity:
                raise HTTPException(
                    400,
                    f"Insufficient stock for {product.name}."
                )

            price = Decimal(str(product.price)).quantize(Decimal("0.01"))
            subtotal = price * cart_item.quantity
            total_amount += subtotal

            order_items_data.append({
                "product_id": product.id,
                "product_name": product.name,
                "price": price,
                "quantity": cart_item.quantity,
                "subtotal": subtotal
            })

        if total_amount <= 0:
            raise HTTPException(400, "Invalid order amount.")

        amount_paise = int(
            (total_amount * 100).quantize(
                Decimal("1"),
                rounding=ROUND_HALF_UP
            )
        )

        client = get_razorpay_client()

        print("Razorpay amount in paise:", amount_paise)

        gateway_order = client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"shop_{current_user.id}_{uuid.uuid4().hex[:16]}",
            "notes": {
                "user_id": str(current_user.id),
                "store": "ShopSphere"
            }
        })

        new_order = Order(
            user_id=current_user.id,
            total_amount=total_amount,
            shipping_address=shipping_address,
            status="pending",
            payment_status="pending",
            payment_method="online",
            razorpay_order_id=gateway_order["id"]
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

        db.commit()
        db.refresh(new_order)

        return {
            "shop_order_id": new_order.id,
            "key_id": RAZORPAY_KEY_ID,
            "order_id": gateway_order["id"],
            "amount": amount_paise,
            "currency": "INR"
        }

    except HTTPException:
        db.rollback()
        raise

    except razorpay.errors.BadRequestError as exc:
        db.rollback()
        print("RAZORPAY BAD REQUEST:", repr(exc))

        raise HTTPException(
            status_code=400,
            detail=f"Razorpay rejected the request: {str(exc)}"
        )

    except SQLAlchemyError as exc:
        db.rollback()
        print("PAYMENT DATABASE ERROR:", repr(exc))

        raise HTTPException(
            status_code=500,
            detail="Database error while creating payment order."
        )

    except Exception as exc:
        db.rollback()
        print("PAYMENT CREATION ERROR:", repr(exc))

        raise HTTPException(
            status_code=500,
            detail="Unable to create Razorpay payment order."
        )


@router.post("/verify")
def verify_payment(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    razorpay_order_id = payload.get("razorpay_order_id")
    razorpay_payment_id = payload.get("razorpay_payment_id")
    razorpay_signature = payload.get("razorpay_signature")

    if not all([
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
    ]):
        raise HTTPException(400, "Payment information is incomplete.")

    try:
        order = (
            db.query(Order)
            .filter(
                Order.razorpay_order_id == razorpay_order_id,
                Order.user_id == current_user.id
            )
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(404, "Payment order not found.")

        if order.payment_status == "paid":
            if order.razorpay_payment_id == razorpay_payment_id:
                saved = (
                    db.query(Order)
                    .options(joinedload(Order.items))
                    .filter(Order.id == order.id)
                    .first()
                )
                return {"message": "Payment already verified.", "order": saved}

            raise HTTPException(400, "This order has already been paid.")

        client = get_razorpay_client()

        client.utility.verify_payment_signature({
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": razorpay_payment_id,
            "razorpay_signature": razorpay_signature
        })

        payment = client.payment.fetch(razorpay_payment_id)

        if payment.get("order_id") != razorpay_order_id:
            raise HTTPException(400, "Payment does not belong to this order.")

        if payment.get("amount") != int(order.total_amount * 100):
            raise HTTPException(400, "Payment amount does not match the order.")

        if payment.get("status") != "captured":
            raise HTTPException(400, "Payment has not been captured.")

        order_items = (
            db.query(OrderItem)
            .filter(OrderItem.order_id == order.id)
            .order_by(OrderItem.product_id)
            .all()
        )

        product_ids = sorted({
            item.product_id
            for item in order_items
            if item.product_id is not None
        })

        products = (
            db.query(Product)
            .filter(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
            .all()
        )

        products_by_id = {product.id: product for product in products}

        for item in order_items:
            product = products_by_id.get(item.product_id)

            if not product or not product.is_active:
                raise HTTPException(
                    400,
                    f"{item.product_name} is unavailable."
                )

            if product.stock < item.quantity:
                raise HTTPException(
                    400,
                    f"Insufficient stock for {item.product_name}."
                )

        for item in order_items:
            products_by_id[item.product_id].stock -= item.quantity

        order.payment_status = "paid"
        order.status = "processing"
        order.razorpay_payment_id = razorpay_payment_id
        order.razorpay_signature = razorpay_signature

        db.query(CartItem).filter(
            CartItem.user_id == current_user.id,
            CartItem.product_id.in_(product_ids)
        ).delete(synchronize_session=False)

        db.commit()

        saved_order = (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.id == order.id)
            .first()
        )

        return {
            "message": "Payment verified successfully.",
            "order": saved_order
        }

    except HTTPException:
        db.rollback()
        raise

    except razorpay.errors.SignatureVerificationError:
        db.rollback()
        raise HTTPException(400, "Invalid Razorpay payment signature.")

    except SQLAlchemyError as exc:
        db.rollback()
        print("PAYMENT DATABASE ERROR:", repr(exc))
        raise HTTPException(500, "Database error while verifying payment.")

    except Exception as exc:
        db.rollback()
        print("PAYMENT VERIFICATION ERROR:", repr(exc))
        raise HTTPException(500, "Unable to verify payment.")
