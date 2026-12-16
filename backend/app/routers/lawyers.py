from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.lawyer import Lawyer
from app.schemas.lawyer import LawyerCreate, LawyerResponse
from app.permissions import require_role
from app.dependencies import get_current_user

router = APIRouter(prefix="/lawyers", tags=["Lawyer Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=LawyerResponse)
def create_lawyer(
    data: LawyerCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    lawyer = Lawyer(**data.model_dump())
    db.add(lawyer)
    db.commit()
    db.refresh(lawyer)
    return lawyer


@router.get("/", response_model=list[LawyerResponse])
def get_lawyers(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Lawyer).all()


@router.get("/{lawyer_id}", response_model=LawyerResponse)
def get_lawyer(
    lawyer_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    lawyer = db.query(Lawyer).filter(Lawyer.lawyer_id == lawyer_id).first()

    if not lawyer:
        raise HTTPException(404, "Lawyer not found")

    return lawyer