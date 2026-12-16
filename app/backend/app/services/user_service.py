"""User management business logic."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Tuple
from app.models.user import User
from app.schemas.user import UserUpdate, UserRoleUpdate


class UserService:
    @staticmethod
    def get_user_profile(user: User) -> User:
        return user

    @staticmethod
    def update_user_profile(db: Session, user: User, user_update: UserUpdate) -> User:
        if user_update.name is not None:
            user.name = user_update.name
        if user_update.phone is not None:
            user.phone = user_update.phone
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def get_all_users(
        db: Session, skip: int = 0, limit: int = 20, search: str = None
    ) -> Tuple[List[User], int]:
        query = db.query(User)
        if search:
            query = query.filter(
                (User.name.ilike(f"%{search}%")) | (User.email.ilike(f"%{search}%"))
            )
        total = query.count()
        users = query.order_by(User.id.desc()).offset(skip).limit(limit).all()
        return users, total

    @staticmethod
    def get_user_by_id(db: Session, user_id: int) -> User:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        return user

    @staticmethod
    def update_user_role(db: Session, user_id: int, role_update: UserRoleUpdate) -> User:
        user = UserService.get_user_by_id(db, user_id)
        user.role = role_update.role
        db.commit()
        db.refresh(user)
        return user
