"""Order routes."""
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderListResponse,
    OrderStatusUpdate,
)
from app.services.order_service import OrderService
from app.dependencies.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def checkout(
    order_in: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Place an order from the user's current shopping cart."""
    return OrderService.create_order(db, current_user.id, order_in)


@router.get("/", response_model=OrderListResponse)
def get_user_orders(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all orders placed by the current user."""
    return OrderService.get_user_orders(db, current_user.id, page=page, limit=limit)


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get details of a specific order belonging to the current user."""
    return OrderService.get_order_by_id(db, order_id, user_id=current_user.id)


@router.put("/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel a pending/confirmed order (restores inventory)."""
    # Verify order ownership
    OrderService.get_order_by_id(db, order_id, user_id=current_user.id)
    return OrderService.update_order_status(
        db, order_id, OrderStatusUpdate(status="cancelled")
    )
