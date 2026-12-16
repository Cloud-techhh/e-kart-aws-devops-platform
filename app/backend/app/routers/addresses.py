"""Address routes."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User
from app.schemas.address import AddressCreate, AddressUpdate, AddressResponse
from app.services.address_service import AddressService
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/addresses", tags=["Addresses"])


@router.get("/", response_model=List[AddressResponse])
def get_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all saved addresses for the current user."""
    return AddressService.get_user_addresses(db, current_user.id)


@router.get("/{address_id}", response_model=AddressResponse)
def get_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get details of a specific address."""
    return AddressService.get_address_by_id(db, address_id, current_user.id)


@router.post("/", response_model=AddressResponse, status_code=status.HTTP_201_CREATED)
def create_address(
    addr_in: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a new delivery address."""
    return AddressService.create_address(db, current_user.id, addr_in)


@router.put("/{address_id}", response_model=AddressResponse)
def update_address(
    address_id: int,
    addr_in: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing delivery address."""
    return AddressService.update_address(db, address_id, current_user.id, addr_in)


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a delivery address."""
    AddressService.delete_address(db, address_id, current_user.id)
    return None
