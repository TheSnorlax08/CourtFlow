from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.case_party import CaseParty
from app.schemas.case_party import CasePartyCreate, CasePartyResponse
from app.dependencies import get_current_user
from app.permissions import require_role

router = APIRouter(prefix="/case-parties", tags=["Case-Party Associations"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CasePartyResponse)
def add_party_to_case(
    data: CasePartyCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    existing = db.query(CaseParty).filter(
        CaseParty.case_id == data.case_id,
        CaseParty.party_id == data.party_id
    ).first()

    if existing:
        raise HTTPException(status_code=409, detail="Party already linked to this case")

    association = CaseParty(**data.model_dump())
    db.add(association)
    db.commit()
    db.refresh(association)
    return association


@router.get("/")
def list_case_parties(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(CaseParty).all()


@router.delete("/{case_id}/{party_id}")
def remove_party_from_case(
    case_id: int,
    party_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    association = db.query(CaseParty).filter(
        CaseParty.case_id == case_id,
        CaseParty.party_id == party_id
    ).first()

    if not association:
        raise HTTPException(status_code=404, detail="Association not found")

    db.delete(association)
    db.commit()
    return {"message": "Party removed from case successfully"}