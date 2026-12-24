
import os
import logging

from dotenv import load_dotenv

# Load environment variables before importing application modules.
load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db

# =========================================================
# MODEL IMPORTS
# =========================================================

from app.models.user import User
from app.models.product import Product
from app.models.cart import CartItem
from app.models.wishlist import WishlistItem
from app.models.order import Order, OrderItem
from app.models.review import ProductReview
from app.models.email_otp import EmailOTP
from app.models.chat import ChatConversation, ChatMessage
from app.models.password_reset_otp import PasswordResetOTP

# =========================================================
# ROUTER IMPORTS
# =========================================================

from app.routers.auth import router as auth_router
from app.routers.products import router as products_router
from app.routers.cart import router as cart_router
from app.routers.wishlist import router as wishlist_router
from app.routers.order import router as orders_router
from app.routers.review import router as reviews_router
from app.routers.payment import router as payment_router
from app.routers.chat import router as chat_router
from app.routers.admin import router as admin_router


# =========================================================
# LOGGING
# =========================================================

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s - %(levelname)s - %(name)s - %(message)s"
)

logger = logging.getLogger(__name__)


# =========================================================
# DATABASE TABLE INITIALIZATION
# =========================================================

# create_all creates missing tables but does not update
# existing production table structures.
# Use Alembic migrations for production schema changes.

if os.getenv("AUTO_CREATE_TABLES", "true").lower() == "true":
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables checked successfully.")

    except Exception:
        logger.exception("Database table initialization failed.")
        raise


# =========================================================
# FASTAPI APPLICATION
# =========================================================

app = FastAPI(
    title="ShopSphere E-Commerce API",
    description="ShopSphere Authentication and E-Commerce Backend",
    version="1.0.0"
)


# =========================================================
# CORS CONFIGURATION
# =========================================================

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
    dict.fromkeys(
        default_origins + environment_origins
    )
)

logger.info(
    "Configured CORS origins: %s",
    allowed_origins
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# ROUTER REGISTRATION
# =========================================================

app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(wishlist_router)
app.include_router(orders_router)
app.include_router(reviews_router)
app.include_router(payment_router)
app.include_router(chat_router)


# =========================================================
# ROOT ENDPOINT
# =========================================================

@app.get("/")
def home():
    return {
        "message": "Welcome to ShopSphere API",
        "status": "Backend is running"
    }


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health_check(
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception:
        logger.exception(
            "Health check failed: database connection error."
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "status": "unhealthy",
                "database": "disconnected"
            }
        )
