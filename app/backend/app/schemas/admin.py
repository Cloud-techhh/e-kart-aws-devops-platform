"""Admin schemas."""
from pydantic import BaseModel
from typing import List
from app.schemas.order import OrderResponse
from app.schemas.product import ProductResponse


class DashboardStatsResponse(BaseModel):
    total_users: int
    total_products: int
    total_orders: int
    total_revenue: float
    pending_orders: int
    confirmed_orders: int
    shipped_orders: int
    delivered_orders: int
    cancelled_orders: int
    low_stock_products_count: int
    recent_orders: List[OrderResponse] = []
    low_stock_products: List[ProductResponse] = []
