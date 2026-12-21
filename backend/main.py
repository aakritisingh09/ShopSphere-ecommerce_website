
import os

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db

# Import models so SQLAlchemy registers their tables.
from app.models.user import User
from app.models.product import Product
from app.models.cart import CartItem
from app.models.wishlist import WishlistItem
from app.models.order import Order, OrderItem
from app.models.review import ProductReview
from app.models.email_otp import EmailOTP

# Import routers.
from app.routers.auth import router as auth_router
from app.routers.products import router as products_router
from app.routers.cart import router as cart_router
from app.routers.wishlist import router as wishlist_router
from app.routers.order import router as orders_router
from app.routers.review import router as reviews_router
from app.routers.payment import router as payment_router


# Create missing database tables.
# Use Alembic migrations for production schema changes.
Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="ShopSphere E-Commerce API",
    description="ShopSphere Authentication and E-Commerce Backend",
    version="1.0.0"
)
# CORS CONFIGURATION

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://shop-sphere-ecommerce-website.vercel.app",
    "https://shop-sphere-ecommerce-website-8ea4.vercel.app",
]

frontend_urls = os.getenv("FRONTEND_URLS", "")

environment_origins = [
    url.strip().rstrip("/")
    for url in frontend_urls.split(",")
    if url.strip()
]

allowed_origins = list(
    dict.fromkeys(default_origins + environment_origins)
)

print("ALLOWED CORS ORIGINS:", allowed_origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers.
app.include_router(auth_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(wishlist_router)
app.include_router(orders_router)
app.include_router(reviews_router)
app.include_router(payment_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to ShopSphere API",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "status": "unhealthy",
                "database": "disconnected"
            }
        )
