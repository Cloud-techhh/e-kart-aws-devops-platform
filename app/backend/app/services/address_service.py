"""Address management business logic."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List
from app.models.address import Address
from app.schemas.address import AddressCreate, AddressUpdate


class AddressService:
    @staticmethod
    def get_user_addresses(db: Session, user_id: int) -> List[Address]:
        return (
            db.query(Address)
            .filter(Address.user_id == user_id)
            .order_by(Address.is_default.desc(), Address.id.desc())
            .all()
        )

    @staticmethod
    def get_address_by_id(db: Session, address_id: int, user_id: int) -> Address:
        address = (
            db.query(Address)
            .filter(Address.id == address_id, Address.user_id == user_id)
            .first()
        )
        if not address:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Address not found",
            )
        return address

    @staticmethod
    def create_address(db: Session, user_id: int, addr_in: AddressCreate) -> Address:
        # If this is set as default or is user's first address, reset other defaults
        existing_count = db.query(Address).filter(Address.user_id == user_id).count()
        is_default = addr_in.is_default or (existing_count == 0)

        if is_default:
            db.query(Address).filter(Address.user_id == user_id).update({"is_default": False})

        address = Address(
            user_id=user_id,
            full_name=addr_in.full_name,
            phone=addr_in.phone,
            address_line=addr_in.address_line,
            city=addr_in.city,
            state=addr_in.state,
            pincode=addr_in.pincode,
            country=addr_in.country,
            is_default=is_default,
        )
        db.add(address)
        db.commit()
        db.refresh(address)
        return address

    @staticmethod
    def update_address(
        db: Session, address_id: int, user_id: int, addr_in: AddressUpdate
    ) -> Address:
        address = AddressService.get_address_by_id(db, address_id, user_id)

        if addr_in.is_default is True:
            db.query(Address).filter(Address.user_id == user_id).update({"is_default": False})
            address.is_default = True
        elif addr_in.is_default is False:
            address.is_default = False

        if addr_in.full_name is not None:
            address.full_name = addr_in.full_name
        if addr_in.phone is not None:
            address.phone = addr_in.phone
        if addr_in.address_line is not None:
            address.address_line = addr_in.address_line
        if addr_in.city is not None:
            address.city = addr_in.city
        if addr_in.state is not None:
            address.state = addr_in.state
        if addr_in.pincode is not None:
            address.pincode = addr_in.pincode
        if addr_in.country is not None:
            address.country = addr_in.country

        db.commit()
        db.refresh(address)
        return address

    @staticmethod
    def delete_address(db: Session, address_id: int, user_id: int) -> None:
        address = AddressService.get_address_by_id(db, address_id, user_id)
        db.delete(address)
        db.commit()
