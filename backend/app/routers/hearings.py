from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.hearing import Hearing
from app.schemas.hearing import HearingCreate, HearingResponse
from app.permissions import require_role
from app.dependencies import get_current_user
from app.schemas.hearing import HearingStatusUpdate

router = APIRouter(prefix="/hearings", tags=["Hearing Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=HearingResponse)
def create_hearing(
    data: HearingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    if data.hearing_status != "scheduled":
        raise HTTPException(400, "New hearings must have scheduled status")

    conflict = db.query(Hearing).filter(
        Hearing.hearing_datetime == data.hearing_datetime,
        Hearing.hearing_status == "scheduled",
        (
            (Hearing.judge_id == data.judge_id) |
            (Hearing.courtroom_id == data.courtroom_id)
        )
    ).first()

    if conflict:
        raise HTTPException(
            409,
            "Judge or courtroom already has a hearing at this time"
        )

    hearing = Hearing(**data.model_dump())
    db.add(hearing)
    db.commit()
    db.refresh(hearing)

    return hearing


@router.get("/", response_model=list[HearingResponse])
def get_hearings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Hearing).all()


@router.get("/{hearing_id}", response_model=HearingResponse)
def get_hearing(
    hearing_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    hearing = db.query(Hearing).filter(
        Hearing.hearing_id == hearing_id
    ).first()

    if not hearing:
        raise HTTPException(404, "Hearing not found")

    return hearing

@router.patch("/{hearing_id}/status")
def update_hearing_status(
    hearing_id: int,
    data: HearingStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    hearing = db.query(Hearing).filter(
        Hearing.hearing_id == hearing_id
    ).first()

    if not hearing:
        raise HTTPException(
            status_code=404,
            detail="Hearing not found"
        )

    hearing.hearing_status = data.hearing_status

    db.commit()
    db.refresh(hearing)

    return {
        "message": "Hearing status updated successfully",
        "hearing": hearing
    }