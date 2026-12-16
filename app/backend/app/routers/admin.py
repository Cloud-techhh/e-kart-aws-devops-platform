"""Admin management routes."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.user import User
from app.schemas.admin import DashboardStatsResponse
from app.schemas.order import OrderListResponse, OrderResponse, OrderStatusUpdate
from app.services.admin_service import AdminService
from app.services.order_service import OrderService
from app.dependencies.auth import get_admin_user

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Get aggregated metrics: revenue, order stats, low stock products."""
    return AdminService.get_dashboard_stats(db)


@router.get("/orders", response_model=OrderListResponse)
def get_all_orders(
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) View all orders placed across the system."""
    return OrderService.get_all_orders(db, status_filter=status, page=page, limit=limit)


@router.put("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_in: OrderStatusUpdate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Update the fulfillment status of an order."""
    return OrderService.update_order_status(db, order_id, status_in)
