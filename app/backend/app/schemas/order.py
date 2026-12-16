"""Order schemas."""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional
from app.schemas.address import AddressResponse
from app.schemas.payment import PaymentResponse
from app.schemas.product import ProductResponse


class OrderItemResponse(BaseModel):
    id: int
    order_id: int
    product_id: Optional[int]
    quantity: int
    price: float
    product: Optional[ProductResponse] = None

    model_config = {"from_attributes": True}


class OrderCreate(BaseModel):
    address_id: int
    payment_method: str = Field("cod", pattern="^(cod|online)$")


class OrderStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|confirmed|shipped|delivered|cancelled)$")


class OrderResponse(BaseModel):
    id: int
    user_id: int
    address_id: Optional[int]
    total_amount: float
    status: str
    created_at: datetime
    updated_at: datetime
    address: Optional[AddressResponse] = None
    items: List[OrderItemResponse] = []
    payment: Optional[PaymentResponse] = None

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    items: List[OrderResponse]
    total: int
    page: int
    limit: int
    total_pages: int
