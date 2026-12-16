from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.party import Party
from app.schemas.party import PartyCreate, PartyResponse
from app.permissions import require_role
from app.dependencies import get_current_user

router = APIRouter(prefix="/parties", tags=["Party Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=PartyResponse)
def create_party(
    data: PartyCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    party = Party(**data.model_dump())
    db.add(party)
    db.commit()
    db.refresh(party)
    return party


@router.get("/", response_model=list[PartyResponse])
def get_parties(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Party).all()


@router.get("/{party_id}", response_model=PartyResponse)
def get_party(
    party_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    party = db.query(Party).filter(Party.party_id == party_id).first()

    if not party:
        raise HTTPException(404, "Party not found")

    return party


@router.delete("/{party_id}")
def delete_party(
    party_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    party = db.query(Party).filter(Party.party_id == party_id).first()

    if not party:
        raise HTTPException(404, "Party not found")

    db.delete(party)
    db.commit()

    return {"message": "Party deleted successfully"}