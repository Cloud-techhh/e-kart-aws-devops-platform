"""Admin dashboard metrics business logic."""
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from typing import Dict, Any
from app.models.user import User
from app.models.product import Product
from app.models.order import Order, OrderItem
from app.models.payment import Payment
from app.services.order_service import OrderService
from app.services.product_service import ProductService


class AdminService:
    @staticmethod
    def get_dashboard_stats(db: Session) -> Dict[str, Any]:
        total_users = db.query(User).count()
        total_products = db.query(Product).count()
        total_orders = db.query(Order).count()

        # Revenue from confirmed, shipped, or delivered orders
        revenue_result = (
            db.query(func.coalesce(func.sum(Order.total_amount), 0.0))
            .filter(Order.status.in_(["confirmed", "shipped", "delivered"]))
            .scalar()
        )
        total_revenue = round(float(revenue_result), 2) if revenue_result else 0.0

        pending_orders = db.query(Order).filter(Order.status == "pending").count()
        confirmed_orders = db.query(Order).filter(Order.status == "confirmed").count()
        shipped_orders = db.query(Order).filter(Order.status == "shipped").count()
        delivered_orders = db.query(Order).filter(Order.status == "delivered").count()
        cancelled_orders = db.query(Order).filter(Order.status == "cancelled").count()

        # Low stock products (stock <= 5)
        low_stock_query = (
            db.query(Product)
            .options(joinedload(Product.images), joinedload(Product.category))
            .filter(Product.stock <= 5)
        )
        low_stock_products_count = low_stock_query.count()
        low_stock_products = [
            ProductService._enrich_product(db, p) for p in low_stock_query.limit(10).all()
        ]

        # Recent 5 orders
        recent_orders_raw = (
            db.query(Order)
            .options(
                joinedload(Order.address),
                joinedload(Order.user),
                joinedload(Order.items).joinedload(OrderItem.product).joinedload(Product.images),
                joinedload(Order.payment),
            )
            .order_by(Order.created_at.desc())
            .limit(5)
            .all()
        )
        recent_orders = [OrderService._format_order(db, o) for o in recent_orders_raw]

        return {
            "total_users": total_users,
            "total_products": total_products,
            "total_orders": total_orders,
            "total_revenue": total_revenue,
            "pending_orders": pending_orders,
            "confirmed_orders": confirmed_orders,
            "shipped_orders": shipped_orders,
            "delivered_orders": delivered_orders,
            "cancelled_orders": cancelled_orders,
            "low_stock_products_count": low_stock_products_count,
            "recent_orders": recent_orders,
            "low_stock_products": low_stock_products,
        }
