from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.court import Court
from app.models.case_type import CaseType
from app.models.courtroom import Courtroom

router = APIRouter(
    prefix="/master-data",
    tags=["Master Data"]
)


# GET ALL COURTS
@router.get("/courts/")
def get_courts(db: Session = Depends(get_db)):

    courts = db.query(Court).order_by(Court.court_name).all()

    return [
        {
            "court_id": court.court_id,
            "court_name": court.court_name,
            "court_type": court.court_type,
            "location": court.location
        }
        for court in courts
    ]


# GET ALL CASE TYPES
@router.get("/case-types/")
def get_case_types(db: Session = Depends(get_db)):

    case_types = db.query(CaseType).order_by(CaseType.type_name).all()

    return [
        {
            "case_type_id": case_type.case_type_id,
            "type_name": case_type.type_name,
            "description": case_type.description
        }
        for case_type in case_types
    ]


# GET COURTROOMS
@router.get("/courtrooms/")
def get_courtrooms(
    court_id: int = None,
    db: Session = Depends(get_db)
):

    query = db.query(Courtroom)

    if court_id is not None:
        query = query.filter(Courtroom.court_id == court_id)

    courtrooms = query.order_by(Courtroom.room_number).all()

    return [
        {
            "courtroom_id": room.courtroom_id,
            "court_id": room.court_id,
            "room_number": room.room_number,
            "room_name": room.room_name
        }
        for room in courtrooms
    ]