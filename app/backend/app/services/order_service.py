"""Order processing business logic."""
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status
from typing import Dict, Any, Optional
import math
import uuid
from app.models.order import Order, OrderItem
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.models.address import Address
from app.models.payment import Payment
from app.schemas.order import OrderCreate, OrderStatusUpdate
from app.services.product_service import ProductService


class OrderService:
    @staticmethod
    def _format_order(db: Session, order: Order) -> Dict[str, Any]:
        """Format an order object with enriched products."""
        items_data = []
        for item in order.items:
            product_data = None
            if item.product:
                product_data = ProductService._enrich_product(db, item.product)
            items_data.append({
                "id": item.id,
                "order_id": item.order_id,
                "product_id": item.product_id,
                "quantity": item.quantity,
                "price": item.price,
                "product": product_data,
            })

        return {
            "id": order.id,
            "user_id": order.user_id,
            "address_id": order.address_id,
            "total_amount": order.total_amount,
            "status": order.status,
            "created_at": order.created_at,
            "updated_at": order.updated_at,
            "address": order.address,
            "items": items_data,
            "payment": order.payment,
        }

    @staticmethod
    def create_order(db: Session, user_id: int, order_in: OrderCreate) -> Dict[str, Any]:
        # 1. Validate Address
        address = (
            db.query(Address)
            .filter(Address.id == order_in.address_id, Address.user_id == user_id)
            .first()
        )
        if not address:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected address was not found or does not belong to you",
            )

        # 2. Validate Cart
        cart = db.query(Cart).filter(Cart.user_id == user_id).first()
        if not cart:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cart is empty",
            )

        cart_items = (
            db.query(CartItem)
            .options(joinedload(CartItem.product))
            .filter(CartItem.cart_id == cart.id)
            .all()
        )

        if not cart_items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cart has no items to order",
            )

        # 3. Check inventory & compute backend total
        total_amount = 0.0
        for item in cart_items:
            product = item.product
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Product with ID {item.product_id} no longer exists",
                )
            if product.stock < item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for '{product.name}'. Available: {product.stock}, in cart: {item.quantity}",
                )
            total_amount += product.price * item.quantity

        total_amount = round(total_amount, 2)

        # 4. Atomic Transaction: Create Order, OrderItems, Payment, reduce stock, clear cart
        try:
            order_status = "confirmed" if order_in.payment_method == "online" else "pending"
            order = Order(
                user_id=user_id,
                address_id=address.id,
                total_amount=total_amount,
                status=order_status,
            )
            db.add(order)
            db.flush()  # Flush to obtain order.id

            # Create order items and update stock
            for item in cart_items:
                order_item = OrderItem(
                    order_id=order.id,
                    product_id=item.product_id,
                    quantity=item.quantity,
                    price=item.product.price,  # Snapshot purchase price
                )
                db.add(order_item)

                # Deduct inventory stock
                item.product.stock -= item.quantity

            # Create payment record
            payment_status = "success" if order_in.payment_method == "online" else "pending"
            payment = Payment(
                order_id=order.id,
                amount=total_amount,
                payment_method=order_in.payment_method,
                status=payment_status,
                transaction_id=f"TXN-{uuid.uuid4().hex[:12].upper()}" if order_in.payment_method == "online" else None,
            )
            db.add(payment)

            # Clear cart
            db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

            db.commit()
            db.refresh(order)
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to place order: {str(e)}",
            )

        return OrderService.get_order_by_id(db, order.id, user_id=user_id)

    @staticmethod
    def get_user_orders(
        db: Session, user_id: int, page: int = 1, limit: int = 10
    ) -> Dict[str, Any]:
        query = (
            db.query(Order)
            .options(
                joinedload(Order.address),
                joinedload(Order.items).joinedload(OrderItem.product).joinedload(Product.images),
                joinedload(Order.payment),
            )
            .filter(Order.user_id == user_id)
        )
        total = query.count()
        total_pages = math.ceil(total / limit) if total > 0 else 1
        orders = (
            query.order_by(Order.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )

        formatted_orders = [OrderService._format_order(db, o) for o in orders]

        return {
            "items": formatted_orders,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
        }

    @staticmethod
    def get_order_by_id(
        db: Session, order_id: int, user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        query = (
            db.query(Order)
            .options(
                joinedload(Order.address),
                joinedload(Order.items).joinedload(OrderItem.product).joinedload(Product.images),
                joinedload(Order.payment),
            )
            .filter(Order.id == order_id)
        )
        if user_id is not None:
            query = query.filter(Order.user_id == user_id)

        order = query.first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )
        return OrderService._format_order(db, order)

    @staticmethod
    def get_all_orders(
        db: Session,
        status_filter: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> Dict[str, Any]:
        query = db.query(Order).options(
            joinedload(Order.address),
            joinedload(Order.user),
            joinedload(Order.items).joinedload(OrderItem.product).joinedload(Product.images),
            joinedload(Order.payment),
        )
        if status_filter:
            query = query.filter(Order.status == status_filter)

        total = query.count()
        total_pages = math.ceil(total / limit) if total > 0 else 1
        orders = (
            query.order_by(Order.created_at.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )

        formatted_orders = [OrderService._format_order(db, o) for o in orders]

        return {
            "items": formatted_orders,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
        }

    @staticmethod
    def update_order_status(
        db: Session, order_id: int, status_in: OrderStatusUpdate
    ) -> Dict[str, Any]:
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found",
            )

        old_status = order.status
        new_status = status_in.status

        # If order is being cancelled, restore product inventory
        if new_status == "cancelled" and old_status != "cancelled":
            for item in order.items:
                if item.product:
                    item.product.stock += item.quantity
            if order.payment:
                order.payment.status = "failed"

        # If delivered and COD, update payment status to success
        if new_status == "delivered" and order.payment and order.payment.payment_method == "cod":
            order.payment.status = "success"

        order.status = new_status
        db.commit()
        db.refresh(order)
        return OrderService.get_order_by_id(db, order.id)
