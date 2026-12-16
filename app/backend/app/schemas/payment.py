"""Payment schemas."""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class PaymentBase(BaseModel):
    payment_method: str = Field(..., pattern="^(cod|online)$")


class PaymentCreate(PaymentBase):
    order_id: int


class PaymentResponse(PaymentBase):
    id: int
    order_id: int
    amount: float
    status: str
    transaction_id: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PaymentProcessRequest(BaseModel):
    order_id: int
    payment_method: str = Field(..., pattern="^(cod|online)$")
    simulate_failure: Optional[bool] = False
