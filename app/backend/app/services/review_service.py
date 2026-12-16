"""Review management business logic."""
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from fastapi import HTTPException, status
from typing import Dict, Any, List
from app.models.review import Review
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.schemas.review import ReviewCreate, ReviewUpdate


class ReviewService:
    @staticmethod
    def _user_has_purchased_product(db: Session, user_id: int, product_id: int) -> bool:
        """Check if user has purchased and received/confirmed this product."""
        count = (
            db.query(OrderItem)
            .join(Order, Order.id == OrderItem.order_id)
            .filter(
                Order.user_id == user_id,
                OrderItem.product_id == product_id,
                Order.status.in_(["confirmed", "shipped", "delivered"]),
            )
            .count()
        )
        return count > 0

    @staticmethod
    def create_review(db: Session, user_id: int, review_in: ReviewCreate) -> Review:
        # 1. Check product exists
        product = db.query(Product).filter(Product.id == review_in.product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        # 2. Check if user already reviewed this product
        existing = (
            db.query(Review)
            .filter(Review.user_id == user_id, Review.product_id == review_in.product_id)
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already reviewed this product. You can update your existing review.",
            )

        # 3. Create review
        review = Review(
            user_id=user_id,
            product_id=review_in.product_id,
            rating=review_in.rating,
            comment=review_in.comment,
        )
        db.add(review)
        db.commit()
        db.refresh(review)
        return (
            db.query(Review)
            .options(joinedload(Review.user))
            .filter(Review.id == review.id)
            .first()
        )

    @staticmethod
    def update_review(
        db: Session, review_id: int, user_id: int, review_in: ReviewUpdate
    ) -> Review:
        review = (
            db.query(Review)
            .filter(Review.id == review_id, Review.user_id == user_id)
            .first()
        )
        if not review:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Review not found or does not belong to you",
            )

        if review_in.rating is not None:
            review.rating = review_in.rating
        if review_in.comment is not None:
            review.comment = review_in.comment

        db.commit()
        db.refresh(review)
        return (
            db.query(Review)
            .options(joinedload(Review.user))
            .filter(Review.id == review.id)
            .first()
        )

    @staticmethod
    def delete_review(db: Session, review_id: int, user_id: int, is_admin: bool = False) -> None:
        query = db.query(Review).filter(Review.id == review_id)
        if not is_admin:
            query = query.filter(Review.user_id == user_id)

        review = query.first()
        if not review:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Review not found",
            )

        db.delete(review)
        db.commit()

    @staticmethod
    def get_product_reviews(db: Session, product_id: int) -> Dict[str, Any]:
        reviews = (
            db.query(Review)
            .options(joinedload(Review.user))
            .filter(Review.product_id == product_id)
            .order_by(Review.created_at.desc())
            .all()
        )

        total_reviews = len(reviews)
        breakdown = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
        total_rating_points = 0

        for r in reviews:
            if 1 <= r.rating <= 5:
                breakdown[r.rating] += 1
                total_rating_points += r.rating

        average_rating = round(total_rating_points / total_reviews, 1) if total_reviews > 0 else 0.0

        return {
            "average_rating": average_rating,
            "total_reviews": total_reviews,
            "rating_breakdown": breakdown,
            "reviews": reviews,
        }

    @staticmethod
    def get_user_reviews(db: Session, user_id: int) -> List[Review]:
        return (
            db.query(Review)
            .options(joinedload(Review.product).joinedload(Product.images))
            .filter(Review.user_id == user_id)
            .order_by(Review.created_at.desc())
            .all()
        )
