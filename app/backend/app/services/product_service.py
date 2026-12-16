"""Product management business logic."""
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from fastapi import HTTPException, status
from typing import Optional, List, Dict, Any
import math
from app.models.product import Product, ProductImage
from app.models.review import Review
from app.models.category import Category
from app.schemas.product import ProductCreate, ProductUpdate


class ProductService:
    @staticmethod
    def _enrich_product(db: Session, product: Product) -> Dict[str, Any]:
        """Attach average rating and review count to product dictionary."""
        rating_stats = (
            db.query(
                func.coalesce(func.avg(Review.rating), 0.0).label("avg_rating"),
                func.count(Review.id).label("count"),
            )
            .filter(Review.product_id == product.id)
            .first()
        )
        avg_rating = round(float(rating_stats.avg_rating), 1) if rating_stats else 0.0
        review_count = int(rating_stats.count) if rating_stats else 0

        # Construct dictionary or object matching schema
        return {
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price": product.price,
            "category_id": product.category_id,
            "brand": product.brand,
            "stock": product.stock,
            "created_at": product.created_at,
            "updated_at": product.updated_at,
            "images": product.images,
            "category": product.category,
            "average_rating": avg_rating,
            "review_count": review_count,
        }

    @staticmethod
    def get_products(
        db: Session,
        search: Optional[str] = None,
        category_id: Optional[int] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        brand: Optional[str] = None,
        in_stock: Optional[bool] = None,
        sort_by: Optional[str] = "newest",  # newest, price_asc, price_desc, rating, popular
        page: int = 1,
        limit: int = 12,
    ) -> Dict[str, Any]:
        query = db.query(Product).options(
            joinedload(Product.images),
            joinedload(Product.category),
        )

        if search:
            search_filter = f"%{search}%"
            query = query.filter(
                (Product.name.ilike(search_filter))
                | (Product.description.ilike(search_filter))
                | (Product.brand.ilike(search_filter))
            )

        if category_id:
            query = query.filter(Product.category_id == category_id)

        if min_price is not None:
            query = query.filter(Product.price >= min_price)

        if max_price is not None:
            query = query.filter(Product.price <= max_price)

        if brand:
            query = query.filter(Product.brand.ilike(brand))

        if in_stock is True:
            query = query.filter(Product.stock > 0)

        # Total count before pagination
        total = query.count()
        total_pages = math.ceil(total / limit) if total > 0 else 1

        # Sorting
        if sort_by == "price_asc":
            query = query.order_by(Product.price.asc())
        elif sort_by == "price_desc":
            query = query.order_by(Product.price.desc())
        elif sort_by == "popular":
            # Order by stock or order count
            query = query.order_by(Product.stock.desc())
        else:  # newest by default
            query = query.order_by(Product.created_at.desc())

        skip = (page - 1) * limit
        products = query.offset(skip).limit(limit).all()

        enriched_items = [ProductService._enrich_product(db, p) for p in products]

        return {
            "items": enriched_items,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
        }

    @staticmethod
    def get_product_by_id(db: Session, product_id: int) -> Dict[str, Any]:
        product = (
            db.query(Product)
            .options(
                joinedload(Product.images),
                joinedload(Product.category),
            )
            .filter(Product.id == product_id)
            .first()
        )
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        return ProductService._enrich_product(db, product)

    @staticmethod
    def create_product(db: Session, prod_in: ProductCreate) -> Dict[str, Any]:
        # Validate category if provided
        if prod_in.category_id:
            cat = db.query(Category).filter(Category.id == prod_in.category_id).first()
            if not cat:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid category ID",
                )

        product = Product(
            name=prod_in.name,
            description=prod_in.description,
            price=prod_in.price,
            category_id=prod_in.category_id,
            brand=prod_in.brand,
            stock=prod_in.stock,
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        # Add images
        if prod_in.image_urls:
            for url in prod_in.image_urls:
                if url.strip():
                    img = ProductImage(product_id=product.id, image_url=url.strip())
                    db.add(img)
            db.commit()
            db.refresh(product)

        return ProductService.get_product_by_id(db, product.id)

    @staticmethod
    def update_product(db: Session, product_id: int, prod_in: ProductUpdate) -> Dict[str, Any]:
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        if prod_in.name is not None:
            product.name = prod_in.name
        if prod_in.description is not None:
            product.description = prod_in.description
        if prod_in.price is not None:
            product.price = prod_in.price
        if prod_in.category_id is not None:
            cat = db.query(Category).filter(Category.id == prod_in.category_id).first()
            if not cat:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid category ID",
                )
            product.category_id = prod_in.category_id
        if prod_in.brand is not None:
            product.brand = prod_in.brand
        if prod_in.stock is not None:
            product.stock = prod_in.stock

        if prod_in.image_urls is not None:
            # Replace images
            db.query(ProductImage).filter(ProductImage.product_id == product_id).delete()
            for url in prod_in.image_urls:
                if url.strip():
                    img = ProductImage(product_id=product.id, image_url=url.strip())
                    db.add(img)

        db.commit()
        db.refresh(product)
        return ProductService.get_product_by_id(db, product.id)

    @staticmethod
    def delete_product(db: Session, product_id: int) -> None:
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        db.delete(product)
        db.commit()

    @staticmethod
    def add_image_to_product(db: Session, product_id: int, image_url: str) -> ProductImage:
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )
        img = ProductImage(product_id=product_id, image_url=image_url)
        db.add(img)
        db.commit()
        db.refresh(img)
        return img

    @staticmethod
    def delete_image(db: Session, image_id: int) -> None:
        img = db.query(ProductImage).filter(ProductImage.id == image_id).first()
        if not img:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Image not found",
            )
        db.delete(img)
        db.commit()
