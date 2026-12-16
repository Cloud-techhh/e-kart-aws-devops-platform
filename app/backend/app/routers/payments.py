"""Payment routes."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.payment import PaymentProcessRequest, PaymentResponse
from app.services.payment_service import PaymentService
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/process", response_model=PaymentResponse)
def process_payment(
    req: PaymentProcessRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Process or simulate payment for an order."""
    return PaymentService.process_payment(db, current_user.id, req)


@router.get("/order/{order_id}", response_model=PaymentResponse)
def get_payment_for_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get payment details for a specific order."""
    return PaymentService.get_payment_by_order(db, order_id, current_user.id)
