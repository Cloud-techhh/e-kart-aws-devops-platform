"""Review routes."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User
from app.schemas.review import (
    ReviewCreate,
    ReviewUpdate,
    ReviewResponse,
    ReviewSummary,
)
from app.services.review_service import ReviewService
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.get("/product/{product_id}", response_model=ReviewSummary)
def get_product_reviews(product_id: int, db: Session = Depends(get_db)):
    """Get all reviews and rating analytics for a product."""
    return ReviewService.get_product_reviews(db, product_id)


@router.get("/my", response_model=List[ReviewResponse])
def get_my_reviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all reviews submitted by the current user."""
    return ReviewService.get_user_reviews(db, current_user.id)


@router.post("/", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    review_in: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a review for a product."""
    return ReviewService.create_review(db, current_user.id, review_in)


@router.put("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    review_in: ReviewUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a review written by the current user."""
    return ReviewService.update_review(db, review_id, current_user.id, review_in)


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a review (customers can delete their own, admin can delete any)."""
    is_admin = current_user.role == "admin"
    ReviewService.delete_review(db, review_id, current_user.id, is_admin=is_admin)
    return None
