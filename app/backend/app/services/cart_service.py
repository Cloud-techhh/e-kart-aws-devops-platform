"""Cart management business logic."""
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status
from typing import Dict, Any
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.schemas.cart import CartItemCreate, CartItemUpdate
from app.services.product_service import ProductService


class CartService:
    @staticmethod
    def get_or_create_cart(db: Session, user_id: int) -> Cart:
        cart = db.query(Cart).filter(Cart.user_id == user_id).first()
        if not cart:
            cart = Cart(user_id=user_id)
            db.add(cart)
            db.commit()
            db.refresh(cart)
        return cart

    @staticmethod
    def get_cart_details(db: Session, user_id: int) -> Dict[str, Any]:
        cart = CartService.get_or_create_cart(db, user_id)
        # Load items with products
        items = (
            db.query(CartItem)
            .options(
                joinedload(CartItem.product).joinedload(Product.images),
                joinedload(CartItem.product).joinedload(Product.category),
            )
            .filter(CartItem.cart_id == cart.id)
            .all()
        )

        formatted_items = []
        total_amount = 0.0
        total_items = 0

        for item in items:
            product_data = ProductService._enrich_product(db, item.product)
            subtotal = round(item.product.price * item.quantity, 2)
            total_amount += subtotal
            total_items += item.quantity

            formatted_items.append({
                "id": item.id,
                "cart_id": item.cart_id,
                "product_id": item.product_id,
                "quantity": item.quantity,
                "product": product_data,
                "subtotal": subtotal,
            })

        return {
            "id": cart.id,
            "user_id": cart.user_id,
            "items": formatted_items,
            "total_items": total_items,
            "total_amount": round(total_amount, 2),
            "created_at": cart.created_at,
            "updated_at": cart.updated_at,
        }

    @staticmethod
    def add_item_to_cart(db: Session, user_id: int, item_in: CartItemCreate) -> Dict[str, Any]:
        cart = CartService.get_or_create_cart(db, user_id)
        product = db.query(Product).filter(Product.id == item_in.product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        if product.stock <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product is out of stock",
            )

        existing_item = (
            db.query(CartItem)
            .filter(CartItem.cart_id == cart.id, CartItem.product_id == item_in.product_id)
            .first()
        )

        if existing_item:
            new_qty = existing_item.quantity + item_in.quantity
            if new_qty > product.stock:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot add {item_in.quantity} more. Only {product.stock} in stock.",
                )
            existing_item.quantity = new_qty
        else:
            if item_in.quantity > product.stock:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Requested quantity exceeds available stock of {product.stock}.",
                )
            cart_item = CartItem(
                cart_id=cart.id,
                product_id=item_in.product_id,
                quantity=item_in.quantity,
            )
            db.add(cart_item)

        db.commit()
        return CartService.get_cart_details(db, user_id)

    @staticmethod
    def update_cart_item(
        db: Session, user_id: int, item_id: int, update_in: CartItemUpdate
    ) -> Dict[str, Any]:
        cart = CartService.get_or_create_cart(db, user_id)
        cart_item = (
            db.query(CartItem)
            .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
            .first()
        )
        if not cart_item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found",
            )

        product = db.query(Product).filter(Product.id == cart_item.product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        if update_in.quantity > product.stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {product.stock} items available in stock",
            )

        cart_item.quantity = update_in.quantity
        db.commit()
        return CartService.get_cart_details(db, user_id)

    @staticmethod
    def remove_cart_item(db: Session, user_id: int, item_id: int) -> Dict[str, Any]:
        cart = CartService.get_or_create_cart(db, user_id)
        cart_item = (
            db.query(CartItem)
            .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
            .first()
        )
        if not cart_item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found",
            )

        db.delete(cart_item)
        db.commit()
        return CartService.get_cart_details(db, user_id)

    @staticmethod
    def clear_cart(db: Session, user_id: int) -> Dict[str, Any]:
        cart = CartService.get_or_create_cart(db, user_id)
        db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        db.commit()
        return CartService.get_cart_details(db, user_id)
