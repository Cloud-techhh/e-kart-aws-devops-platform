"""Payment management business logic."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
import uuid
from app.models.payment import Payment
from app.models.order import Order
from app.schemas.payment import PaymentProcessRequest, PaymentResponse


class PaymentService:
    @staticmethod
    def process_payment(db: Session, user_id: int, req: PaymentProcessRequest) -> Payment:
        # Validate order exists and belongs to user
        order = (
            db.query(Order)
            .filter(Order.id == req.order_id, Order.user_id == user_id)
            .first()
        )
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found or does not belong to you",
            )

        # Look for existing payment record or create one
        payment = db.query(Payment).filter(Payment.order_id == order.id).first()
        if not payment:
            payment = Payment(
                order_id=order.id,
                amount=order.total_amount,
                payment_method=req.payment_method,
                status="pending",
            )
            db.add(payment)

        # Simulate online payment gateway response
        if req.payment_method == "online":
            if req.simulate_failure:
                payment.status = "failed"
                order.status = "pending"
            else:
                payment.status = "success"
                payment.transaction_id = f"TXN-{uuid.uuid4().hex[:12].upper()}"
                order.status = "confirmed"
        else:  # COD
            payment.status = "pending"
            payment.payment_method = "cod"
            order.status = "pending"

        db.commit()
        db.refresh(payment)
        return payment

    @staticmethod
    def get_payment_by_order(db: Session, order_id: int, user_id: int) -> Payment:
        order = (
            db.query(Order)
            .filter(Order.id == order_id, Order.user_id == user_id)
            .first()
        )
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        payment = db.query(Payment).filter(Payment.order_id == order_id).first()
        if not payment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Payment record not found for this order",
            )
        return payment
