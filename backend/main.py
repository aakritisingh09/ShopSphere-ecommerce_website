from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models.cart import CartItem
from app.routers.cart import router as cart_router
from app.database import Base, engine
from app.models.user import User
from app.models.product import Product
from app.routers.auth import router as auth_router
from app.routers.products import router as products_router
from app.models.wishlist import WishlistItem
from app.routers.wishlist import router as wishlist_router
from app.models.order import Order, OrderItem
from app.routers.order import router as orders_router
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ShopSphere E-Commerce API",
    description="ShopSphere Authentication and E-Commerce Backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://shop-sphere-ecommerce-website.vercel.app",
        "https://shop-sphere-ecommerce-website-8ea4-mjzz2t8iq-aakritisingh09.vercel.app"
        
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(wishlist_router)
app.include_router(orders_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to ShopSphere API",
        "status": "Backend is running"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
