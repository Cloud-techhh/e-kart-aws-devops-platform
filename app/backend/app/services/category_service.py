"""Category management business logic."""
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status
from typing import List, Dict, Any
from app.models.category import Category
from app.models.product import Product
from app.schemas.category import CategoryCreate, CategoryUpdate


class CategoryService:
    @staticmethod
    def get_all_categories(db: Session) -> List[Dict[str, Any]]:
        categories = db.query(Category).order_by(Category.name.asc()).all()
        result = []
        for cat in categories:
            count = db.query(func.count(Product.id)).filter(Product.category_id == cat.id).scalar()
            result.append({
                "id": cat.id,
                "name": cat.name,
                "description": cat.description,
                "created_at": cat.created_at,
                "updated_at": cat.updated_at,
                "product_count": count or 0,
            })
        return result

    @staticmethod
    def get_category_by_id(db: Session, category_id: int) -> Category:
        category = db.query(Category).filter(Category.id == category_id).first()
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return category

    @staticmethod
    def create_category(db: Session, cat_in: CategoryCreate) -> Category:
        existing = db.query(Category).filter(Category.name.ilike(cat_in.name)).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Category with this name already exists",
            )
        category = Category(name=cat_in.name, description=cat_in.description)
        db.add(category)
        db.commit()
        db.refresh(category)
        return category

    @staticmethod
    def update_category(db: Session, category_id: int, cat_in: CategoryUpdate) -> Category:
        category = CategoryService.get_category_by_id(db, category_id)
        if cat_in.name is not None:
            # Check unique name conflict
            existing = (
                db.query(Category)
                .filter(Category.name.ilike(cat_in.name), Category.id != category_id)
                .first()
            )
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Another category with this name already exists",
                )
            category.name = cat_in.name
        if cat_in.description is not None:
            category.description = cat_in.description

        db.commit()
        db.refresh(category)
        return category

    @staticmethod
    def delete_category(db: Session, category_id: int) -> None:
        category = CategoryService.get_category_by_id(db, category_id)
        db.delete(category)
        db.commit()
