
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.user import User
from app.models.order import Order
from app.models.product import Product
from app.utils.dependencies import require_admin


router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"]
)


@router.get("/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    try:
        total_users = db.query(User).filter(
            User.role == "user"
        ).count()

        total_products = db.query(Product).count()

        total_orders = db.query(Order).count()

        total_revenue = db.query(
            func.coalesce(
                func.sum(Order.total_amount),
                0
            )
        ).filter(
            Order.status != "cancelled",
            Order.payment_status == "paid"
        ).scalar()

        pending_orders = db.query(Order).filter(
            Order.status == "pending"
        ).count()

        delivered_orders = db.query(Order).filter(
            Order.status == "delivered"
        ).count()

        cancelled_orders = db.query(Order).filter(
            Order.status == "cancelled"
        ).count()

        return {
            "total_users": total_users,
            "total_products": total_products,
            "total_orders": total_orders,
            "total_revenue": float(total_revenue or 0),
            "pending_orders": pending_orders,
            "delivered_orders": delivered_orders,
            "cancelled_orders": cancelled_orders
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve dashboard statistics."
        )
