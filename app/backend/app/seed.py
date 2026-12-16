"""
Database seeder for the Kart e-commerce application.
Populates realistic categories, products, images, default admin, test customer, addresses, and reviews.
"""
import os
import sys

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.category import Category
from app.models.product import Product, ProductImage
from app.models.cart import Cart
from app.models.address import Address
from app.models.review import Review
from app.utils.security import hash_password


def seed_database():
    print("Connecting to database and creating tables if not present...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Create Default Admin User
        admin_user = db.query(User).filter(User.email == "admin@kart.com").first()
        if not admin_user:
            print("Creating default admin: admin@kart.com ...")
            admin_user = User(
                name="Kart Administrator",
                email="admin@kart.com",
                password_hash=hash_password("Admin@123"),
                phone="9876543210",
                role="admin",
            )
            db.add(admin_user)
            db.flush()
            admin_cart = Cart(user_id=admin_user.id)
            db.add(admin_cart)

        # 2. Create Demo Customer User
        customer_user = db.query(User).filter(User.email == "john@example.com").first()
        if not customer_user:
            print("Creating demo customer: john@example.com ...")
            customer_user = User(
                name="John Doe",
                email="john@example.com",
                password_hash=hash_password("Password@123"),
                phone="9812345678",
                role="customer",
            )
            db.add(customer_user)
            db.flush()
            customer_cart = Cart(user_id=customer_user.id)
            db.add(customer_cart)

            # Add default address for customer
            addr = Address(
                user_id=customer_user.id,
                full_name="John Doe",
                phone="9812345678",
                address_line="Flat 402, Skyline Residency, 12th Main",
                city="Bengaluru",
                state="Karnataka",
                pincode="560001",
                country="India",
                is_default=True,
            )
            db.add(addr)

        db.commit()

        # 3. Create Categories
        categories_data = [
            {"name": "Electronics", "description": "Laptops, smartphones, smartwatches, audio devices and gadgets."},
            {"name": "Fashion", "description": "Trendy clothing, footwear, watches, and accessories for men and women."},
            {"name": "Home & Kitchen", "description": "Smart appliances, furniture, cookware, and modern home decor."},
            {"name": "Books", "description": "Bestselling fiction, non-fiction, academic, and self-help books."},
            {"name": "Beauty & Personal Care", "description": "Skincare, haircare, fragrances, and grooming essentials."},
            {"name": "Sports & Fitness", "description": "Gym equipment, athletic wear, outdoor gear, and accessories."},
        ]

        category_map = {}
        for cat_data in categories_data:
            cat = db.query(Category).filter(Category.name == cat_data["name"]).first()
            if not cat:
                cat = Category(name=cat_data["name"], description=cat_data["description"])
                db.add(cat)
                db.flush()
            category_map[cat_data["name"]] = cat.id

        db.commit()

        # 4. Create Products & Images
        products_data = [
            # Electronics
            {
                "name": "Apple MacBook Pro 16\" M3 Max",
                "description": "The ultimate pro laptop with 16-core CPU, 40-core GPU, 36GB Unified Memory, and stunning Liquid Retina XDR display.",
                "price": 249999.00,
                "category": "Electronics",
                "brand": "Apple",
                "stock": 15,
                "images": [
                    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Sony WH-1000XM5 Wireless Headphones",
                "description": "Industry-leading noise canceling with dual processors, 8 microphones, 30-hour battery life, and crystal-clear hands-free calling.",
                "price": 29990.00,
                "category": "Electronics",
                "brand": "Sony",
                "stock": 25,
                "images": [
                    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Samsung Galaxy S24 Ultra (512GB)",
                "description": "Titanium frame, 200MP camera with Galaxy AI, Snapdragon 8 Gen 3 processor, and built-in S-Pen.",
                "price": 129999.00,
                "category": "Electronics",
                "brand": "Samsung",
                "stock": 18,
                "images": [
                    "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Apple Watch Ultra 2 GPS + Cellular",
                "description": "Rugged 49mm titanium case, precision dual-frequency GPS, up to 36-hour battery life, and depth gauge for diving.",
                "price": 89900.00,
                "category": "Electronics",
                "brand": "Apple",
                "stock": 10,
                "images": [
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Logitech MX Master 3S Wireless Mouse",
                "description": "Quiet click ergonomic wireless mouse with 8K DPI sensor on glass, MagSpeed scrolling, and multi-device flow.",
                "price": 8495.00,
                "category": "Electronics",
                "brand": "Logitech",
                "stock": 4,  # Low stock test
                "images": [
                    "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&auto=format&fit=crop&q=80",
                ],
            },
            # Fashion
            {
                "name": "Classic Italian Leather Jacket",
                "description": "Handcrafted 100% genuine lambskin leather biker jacket with premium brass zippers and quilted satin interior.",
                "price": 14999.00,
                "category": "Fashion",
                "brand": "AeroLeather",
                "stock": 12,
                "images": [
                    "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1521223890158-f9f7c3d5d504?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Nike Air Jordan 1 Retro High OG",
                "description": "Iconic high-top basketball sneaker featuring premium leather, encapsulated Air-Sole cushioning, and rubber traction outsole.",
                "price": 16995.00,
                "category": "Fashion",
                "brand": "Nike",
                "stock": 8,
                "images": [
                    "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1597045566677-8cf032ed6634?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Fossil Minimalist Chronograph Watch",
                "description": "Stainless steel 44mm case with genuine brown leather strap, water resistant to 50 meters, and quartz movement.",
                "price": 9495.00,
                "category": "Fashion",
                "brand": "Fossil",
                "stock": 3,  # Low stock test
                "images": [
                    "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80",
                ],
            },
            # Home & Kitchen
            {
                "name": "De'Longhi Magnifica S Espresso Machine",
                "description": "Bean-to-cup automatic espresso and cappuccino maker with manual milk frother and customizable aroma settings.",
                "price": 45990.00,
                "category": "Home & Kitchen",
                "brand": "De'Longhi",
                "stock": 7,
                "images": [
                    "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Cast Iron Dutch Oven 6-Quart",
                "description": "Enameled heavy-duty cast iron Dutch oven with lid for braising, baking sourdough, roasting, and stews.",
                "price": 4999.00,
                "category": "Home & Kitchen",
                "brand": "Lodge",
                "stock": 20,
                "images": [
                    "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=800&auto=format&fit=crop&q=80",
                ],
            },
            # Books
            {
                "name": "Atomic Habits by James Clear",
                "description": "An easy & proven way to build good habits & break bad ones. Hardcover edition with bonus habit tracking templates.",
                "price": 699.00,
                "category": "Books",
                "brand": "Penguin Random House",
                "stock": 50,
                "images": [
                    "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80",
                ],
            },
            {
                "name": "Designing Data-Intensive Applications",
                "description": "The big ideas behind reliable, scalable, and maintainable systems by Martin Kleppmann. Essential for engineers.",
                "price": 1850.00,
                "category": "Books",
                "brand": "O'Reilly Media",
                "stock": 30,
                "images": [
                    "https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?w=800&auto=format&fit=crop&q=80",
                ],
            },
            # Beauty & Personal Care
            {
                "name": "Dyson Supersonic Nural Hair Dryer",
                "description": "Smart sensor technology that automatically protects scalp health and enhances natural shine with fast intelligent heat.",
                "price": 39900.00,
                "category": "Beauty & Personal Care",
                "brand": "Dyson",
                "stock": 14,
                "images": [
                    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&auto=format&fit=crop&q=80",
                ],
            },
            # Sports & Fitness
            {
                "name": "Bowflex SelectTech 552 Adjustable Dumbbells",
                "description": "Replaces 15 sets of weights with selector dial mechanism ranging from 5 to 52.5 lbs per dumbbell.",
                "price": 32500.00,
                "category": "Sports & Fitness",
                "brand": "Bowflex",
                "stock": 6,
                "images": [
                    "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&auto=format&fit=crop&q=80",
                ],
            },
        ]

        for p_data in products_data:
            existing_prod = db.query(Product).filter(Product.name == p_data["name"]).first()
            if not existing_prod:
                prod = Product(
                    name=p_data["name"],
                    description=p_data["description"],
                    price=p_data["price"],
                    category_id=category_map.get(p_data["category"]),
                    brand=p_data["brand"],
                    stock=p_data["stock"],
                )
                db.add(prod)
                db.flush()

                for img_url in p_data["images"]:
                    img = ProductImage(product_id=prod.id, image_url=img_url)
                    db.add(img)

                # Add sample review by John Doe
                if customer_user:
                    sample_review = Review(
                        user_id=customer_user.id,
                        product_id=prod.id,
                        rating=5 if prod.price > 20000 else 4,
                        comment=f"Excellent product! The quality of {prod.name} exceeded my expectations. Fast delivery by Kart!",
                    )
                    db.add(sample_review)

        db.commit()
        print("[SUCCESS] Database seeding completed successfully!")
        print("Credentials for testing:")
        print(" - Admin: admin@kart.com / Admin@123")
        print(" - Customer: john@example.com / Password@123")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] during seeding: {e}")
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
