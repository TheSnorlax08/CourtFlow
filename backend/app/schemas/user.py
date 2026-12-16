from pydantic import BaseModel, EmailStr, Field, ConfigDict, model_validator
from typing import Literal, Optional
from datetime import date


class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: Literal["admin", "clerk", "judge", "lawyer"]
    phone: Optional[str] = Field(default=None, max_length=15)

    # Lawyer details
    bar_registration_no: Optional[str] = None
    specialization: Optional[str] = None

    # Judge details
    designation: Optional[str] = None
    appointment_date: Optional[date] = None

    @model_validator(mode="after")
    def validate_role_details(self):
        if self.role == "lawyer" and not self.bar_registration_no:
            raise ValueError(
                "Bar registration number is required for lawyers"
            )
        return self


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    full_name: str
    email: str
    role: str
    phone: Optional[str] = None
    is_active: bool