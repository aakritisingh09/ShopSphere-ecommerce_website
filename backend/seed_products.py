
from decimal import Decimal

from app.database import SessionLocal
from app.models.product import Product


products = [
    {"name": "Wireless Headphones", "category": "Electronics", "price": 2499, "stock": 10},
    {"name": "Smart Watch Pro", "category": "Electronics", "price": 3299, "stock": 5},
    {"name": "Classic Sneakers", "category": "Fashion", "price": 1899, "stock": 0},
    {"name": "Premium Backpack", "category": "Fashion", "price": 1499, "stock": 8},
    {"name": "Modern Sunglasses", "category": "Accessories", "price": 999, "stock": 12},
    {"name": "Luxury Perfume", "category": "Accessories", "price": 1799, "stock": 3},
    {"name": "Bluetooth Speaker", "category": "Electronics", "price": 1299, "stock": 7},
    {"name": "Minimal Desk Lamp", "category": "Home & Living", "price": 1199, "stock": 4},
    {"name": "Cozy Throw Blanket", "category": "Home & Living", "price": 899, "stock": 6},
    {"name": "Fitness Tracker Band", "category": "Sports", "price": 1599, "stock": 9},
    {"name": "Yoga Mat Pro", "category": "Sports", "price": 1299, "stock": 2},
    {"name": "Kids' Play Tent", "category": "Kids", "price": 1499, "stock": 5},
    {"name": "Children's Storybook", "category": "Kids", "price": 499, "stock": 15},
    {"name": "Men's Casual Shirt", "category": "Men", "price": 1299, "stock": 2},
    {"name": "Women's Summer Dress", "category": "Women", "price": 1599, "stock": 0},
    {"name": "GenZ Trendy Hoodie", "category": "GenZ", "price": 1799, "stock": 1},
    {"name": "Wireless Earbuds", "category": "Electronics", "price": 1999, "stock": 4},
    {"name": "Smartphone G12", "category": "Electronics", "price": 14999, "stock": 3},
    {"name": "Gaming Laptop X", "category": "Electronics", "price": 79999, "stock": 6},
    {"name": "4K Ultra HD TV", "category": "Electronics", "price": 49999, "stock": 4},
    {"name": "Smart Home Hub", "category": "Electronics", "price": 5999, "stock": 3},
    {"name": "Wireless Charging Pad", "category": "Electronics", "price": 1999, "stock": 2},
    {"name": "Noise-Canceling Headphones", "category": "Electronics", "price": 6999, "stock": 3},
    {"name": "Smart Thermostat", "category": "Electronics", "price": 8999, "stock": 8},
]


def seed_products():
    db = SessionLocal()

    try:
        # Hide old demo products.
        old_products = (
            db.query(Product)
            .filter(Product.name == "Premium Leather Handbag")
            .all()
        )

        for product in old_products:
            product.is_active = False

        # Insert or update the 24 products.
        for item in products:
            existing = (
                db.query(Product)
                .filter(Product.name == item["name"])
                .first()
            )

            if existing:
                existing.category = item["category"]
                existing.price = Decimal(str(item["price"]))
                existing.stock = item["stock"]
                existing.is_active = True

            else:
                new_product = Product(
                    name=item["name"],
                    category=item["category"],
                    price=Decimal(str(item["price"])),
                    stock=item["stock"],
                    is_active=True,
                )

                db.add(new_product)

        db.commit()

        active_count = (
            db.query(Product)
            .filter(Product.is_active.is_(True))
            .count()
        )

        print("Successfully seeded all 24 ShopSphere products.")
        print("Active products in database:", active_count)

    except Exception as error:
        db.rollback()
        print("Seeding failed:", error)
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_products()
