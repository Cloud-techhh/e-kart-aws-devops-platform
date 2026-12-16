"""Product routes."""
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.user import User
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    ProductListResponse,
    ProductImageResponse,
    ProductImageCreate,
)
from app.services.product_service import ProductService
from app.dependencies.auth import get_admin_user

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("/", response_model=ProductListResponse)
def get_products(
    search: Optional[str] = Query(None, description="Search term for product name, description, brand"),
    category_id: Optional[int] = Query(None, description="Filter by category ID"),
    min_price: Optional[float] = Query(None, ge=0, description="Minimum price filter"),
    max_price: Optional[float] = Query(None, ge=0, description="Maximum price filter"),
    brand: Optional[str] = Query(None, description="Filter by brand"),
    in_stock: Optional[bool] = Query(None, description="Filter only in-stock items"),
    sort_by: Optional[str] = Query(
        "newest",
        description="Sort by: newest, price_asc, price_desc, popular",
    ),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(12, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
):
    """List products with filtering, search, sorting, and pagination."""
    return ProductService.get_products(
        db,
        search=search,
        category_id=category_id,
        min_price=min_price,
        max_price=max_price,
        brand=brand,
        in_stock=in_stock,
        sort_by=sort_by,
        page=page,
        limit=limit,
    )


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Get single product details by ID."""
    return ProductService.get_product_by_id(db, product_id)


@router.post("/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    prod_in: ProductCreate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Create a new product."""
    return ProductService.create_product(db, prod_in)


@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    prod_in: ProductUpdate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Update product details."""
    return ProductService.update_product(db, product_id, prod_in)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Delete a product."""
    ProductService.delete_product(db, product_id)
    return None


@router.post("/{product_id}/images", response_model=ProductImageResponse, status_code=status.HTTP_201_CREATED)
def add_product_image(
    product_id: int,
    image_in: ProductImageCreate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Add an image to a product."""
    return ProductService.add_image_to_product(db, product_id, image_in.image_url)


@router.delete("/images/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product_image(
    image_id: int,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Delete a product image."""
    ProductService.delete_image(db, image_id)
    return None
