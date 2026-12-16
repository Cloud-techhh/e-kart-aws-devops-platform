"""Authentication business logic."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.models.cart import Cart
from app.schemas.user import UserCreate, UserLogin
from app.schemas.auth import Token
from app.utils.security import hash_password, verify_password, create_access_token


class AuthService:
    @staticmethod
    def register_user(db: Session, user_in: UserCreate) -> Token:
        # Check if email already exists
        existing_user = db.query(User).filter(User.email == user_in.email.lower()).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )

        # Hash password and create user
        hashed_pwd = hash_password(user_in.password)
        db_user = User(
            name=user_in.name,
            email=user_in.email.lower(),
            password_hash=hashed_pwd,
            phone=user_in.phone,
            role="customer",
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)

        # Create cart for new user
        cart = Cart(user_id=db_user.id)
        db.add(cart)
        db.commit()

        # Generate JWT token
        token_data = {"sub": str(db_user.id), "email": db_user.email, "role": db_user.role}
        access_token = create_access_token(token_data)

        return Token(access_token=access_token, token_type="bearer", user=db_user)

    @staticmethod
    def login_user(db: Session, login_data: UserLogin) -> Token:
        user = db.query(User).filter(User.email == login_data.email.lower()).first()
        if not user or not verify_password(login_data.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        token_data = {"sub": str(user.id), "email": user.email, "role": user.role}
        access_token = create_access_token(token_data)

        return Token(access_token=access_token, token_type="bearer", user=user)
