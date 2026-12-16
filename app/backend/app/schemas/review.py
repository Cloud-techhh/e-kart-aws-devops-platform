"""Review schemas."""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from app.schemas.user import UserResponse


class ReviewCreate(BaseModel):
    product_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1000)


class ReviewUpdate(BaseModel):
    rating: Optional[int] = Field(None, ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1000)


class ReviewResponse(BaseModel):
    id: int
    user_id: int
    product_id: int
    rating: int
    comment: Optional[str]
    created_at: datetime
    updated_at: datetime
    user: Optional[UserResponse] = None

    model_config = {"from_attributes": True}


class ReviewSummary(BaseModel):
    average_rating: float
    total_reviews: int
    rating_breakdown: dict[int, int]
    reviews: List[ReviewResponse]
