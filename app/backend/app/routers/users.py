"""User management routes."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate, UserRoleUpdate
from app.services.user_service import UserService
from app.dependencies.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/profile", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    """Get current user's profile."""
    return current_user


@router.put("/profile", response_model=UserResponse)
def update_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update current user's personal profile (name, phone)."""
    return UserService.update_user_profile(db, current_user, user_update)


@router.get("/", response_model=List[UserResponse])
def get_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) List all registered users."""
    users, _ = UserService.get_all_users(db, skip=skip, limit=limit, search=search)
    return users


@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Get detailed information about a specific user."""
    return UserService.get_user_by_id(db, user_id)


@router.put("/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    role_update: UserRoleUpdate,
    admin_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    """(Admin) Update a user's role between customer and admin."""
    return UserService.update_user_role(db, user_id, role_update)
