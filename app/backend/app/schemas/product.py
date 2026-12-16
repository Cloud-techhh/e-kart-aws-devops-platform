"""Product schemas."""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from app.schemas.category import CategoryResponse


class ProductImageBase(BaseModel):
    image_url: str = Field(..., max_length=500)


class ProductImageCreate(ProductImageBase):
    pass


class ProductImageResponse(ProductImageBase):
    id: int
    product_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    price: float = Field(..., gt=0)
    category_id: Optional[int] = None
    brand: Optional[str] = Field(None, max_length=100)
    stock: int = Field(..., ge=0)


class ProductCreate(ProductBase):
    image_urls: Optional[List[str]] = []


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    price: Optional[float] = Field(None, gt=0)
    category_id: Optional[int] = None
    brand: Optional[str] = Field(None, max_length=100)
    stock: Optional[int] = Field(None, ge=0)
    image_urls: Optional[List[str]] = None


class ProductResponse(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime
    images: List[ProductImageResponse] = []
    category: Optional[CategoryResponse] = None
    average_rating: Optional[float] = 0.0
    review_count: Optional[int] = 0

    model_config = {"from_attributes": True}


class ProductListResponse(BaseModel):
    items: List[ProductResponse]
    total: int
    page: int
    limit: int
    total_pages: int
