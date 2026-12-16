from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date
from pydantic import BaseModel

from app.models.case import Case
from app.models.lawyer import Lawyer

from app.database import SessionLocal
from app.models.case_lawyer import CaseLawyer
from app.schemas.case_lawyer import CaseLawyerCreate, CaseLawyerResponse
from app.dependencies import get_current_user
from app.permissions import require_role

router = APIRouter(
    prefix="/case-lawyers",
    tags=["Case-Lawyer Associations"]
)

class LawyerReassignment(BaseModel):
    lawyer_id: int
    representation_role: str


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CaseLawyerResponse)
def add_lawyer_to_case(
    data: CaseLawyerCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    existing = db.query(CaseLawyer).filter(
        CaseLawyer.case_id == data.case_id,
        CaseLawyer.lawyer_id == data.lawyer_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Lawyer already linked to this case"
        )

    association = CaseLawyer(**data.model_dump())
    db.add(association)
    db.commit()
    db.refresh(association)
    return association


@router.get("/")
def list_case_lawyers(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(CaseLawyer).all()


@router.delete("/{case_id}/{lawyer_id}")
def remove_lawyer_from_case(
    case_id: int,
    lawyer_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    association = db.query(CaseLawyer).filter(
        CaseLawyer.case_id == case_id,
        CaseLawyer.lawyer_id == lawyer_id
    ).first()

    if not association:
        raise HTTPException(status_code=404, detail="Association not found")

    db.delete(association)
    db.commit()

    return {"message": "Lawyer removed from case successfully"}
@router.post("/reassign/{case_id}")
def reassign_lawyer(
    case_id: int,
    data: LawyerReassignment,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    # Check whether the case exists
    case = db.query(Case).filter(
        Case.case_id == case_id
    ).first()

    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    # Check whether the new lawyer exists
    lawyer = db.query(Lawyer).filter(
        Lawyer.lawyer_id == data.lawyer_id
    ).first()

    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer not found")

    # Find the currently assigned lawyer for this role
    current_assignment = db.query(CaseLawyer).filter(
        CaseLawyer.case_id == case_id,
        CaseLawyer.representation_role == data.representation_role,
        CaseLawyer.end_date.is_(None)
    ).first()

    if current_assignment and current_assignment.lawyer_id == data.lawyer_id:
        raise HTTPException(
            status_code=409,
            detail="This lawyer is already assigned to this case role"
        )

    try:
        # Close the previous assignment
        if current_assignment:
            current_assignment.end_date = date.today()

        # Create the new assignment
        new_assignment = CaseLawyer(
            case_id=case_id,
            lawyer_id=data.lawyer_id,
            representation_role=data.representation_role,
            assigned_date=date.today(),
            end_date=None
        )

        db.add(new_assignment)
        db.commit()
        db.refresh(new_assignment)

        return {
            "message": "Lawyer reassigned successfully",
            "assignment_id": new_assignment.case_lawyer_id,
            "lawyer_id": new_assignment.lawyer_id,
            "representation_role": new_assignment.representation_role
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Lawyer reassignment failed"
        )