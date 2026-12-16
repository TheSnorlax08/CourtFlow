from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models.user import User
from app.models.lawyer import Lawyer
from app.models.judge import Judge

from app.schemas.user import UserCreate, UserResponse
from app.permissions import require_role
from app.security import hash_password

router = APIRouter(prefix="/users", tags=["User Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=UserResponse, status_code=201)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    if user_data.role == "lawyer":
        existing_lawyer = db.query(Lawyer).filter(
            Lawyer.bar_registration_no == user_data.bar_registration_no
        ).first()

        if existing_lawyer:
            raise HTTPException(
                status_code=400,
                detail="Bar registration number already exists"
            )

    try:
        # Create user account
        new_user = User(
            full_name=user_data.full_name,
            email=user_data.email,
            password_hash=hash_password(user_data.password),
            role=user_data.role,
            phone=user_data.phone,
            is_active=True
        )

        db.add(new_user)
        db.flush()

        # Automatically create Lawyer profile
        if user_data.role == "lawyer":
            new_lawyer = Lawyer(
                user_id=new_user.user_id,
                bar_registration_no=user_data.bar_registration_no,
                specialization=user_data.specialization
            )
            db.add(new_lawyer)

        # Automatically create Judge profile
        elif user_data.role == "judge":
            new_judge = Judge(
                user_id=new_user.user_id,
                designation=user_data.designation,
                appointment_date=user_data.appointment_date
            )
            db.add(new_judge)

        db.commit()
        db.refresh(new_user)

        return new_user

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Account or professional registration details already exist"
        )

    except Exception:
        db.rollback()
        raise


@router.get("/")
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    users = db.query(User).all()

    return [
        {
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "is_active": user.is_active
        }
        for user in users
    ]


@router.get("/profile")
def get_profile(
    current_user=Depends(
        require_role("admin", "clerk", "judge", "lawyer")
    )
):
    return {
        "user_id": current_user.user_id,
        "name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role
    }