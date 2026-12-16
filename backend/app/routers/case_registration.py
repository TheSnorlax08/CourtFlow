from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.dependencies import get_current_user
from app.permissions import require_role
from app.services.audit_service import log_action

from app.models.case import Case
from app.models.party import Party
from app.models.case_party import CaseParty
from app.models.lawyer import Lawyer
from app.models.case_lawyer import CaseLawyer
from app.models.judge import Judge
from app.models.case_assignment import CaseAssignment
from app.models.hearing import Hearing
from app.models.court import Court
from app.models.case_type import CaseType
from app.models.courtroom import Courtroom


router = APIRouter(
    prefix="/case-registration",
    tags=["Complete Case Registration"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# -------------------------------
# REQUEST SCHEMAS
# -------------------------------

class PartyInput(BaseModel):
    party_name: str
    party_type: str | None = None
    contact_number: str | None = None
    address: str | None = None
    party_role: str


class LawyerInput(BaseModel):
    lawyer_id: int
    representation_role: str


class HearingInput(BaseModel):
    courtroom_id: int
    hearing_datetime: datetime
    hearing_notes: str | None = None


class CaseRegistrationInput(BaseModel):
    case_number: str
    court_id: int
    case_type_id: int
    title: str
    filing_date: datetime
    status: str = "filed"

    parties: list[PartyInput] = Field(min_length=2)
    lawyers: list[LawyerInput] = Field(default_factory=list)

    judge_id: int
    first_hearing: HearingInput


# -------------------------------
# RESPONSE SCHEMA
# -------------------------------

class CaseRegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    message: str
    case_id: int
    case_number: str
    status: str


# -------------------------------
# COMPLETE REGISTRATION API
# -------------------------------

@router.post("/", response_model=CaseRegistrationResponse)
def register_complete_case(
    data: CaseRegistrationInput,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):

    try:

        # 1. Validate court and case type

        court = db.query(Court).filter(
            Court.court_id == data.court_id
        ).first()

        case_type = db.query(CaseType).filter(
            CaseType.case_type_id == data.case_type_id
        ).first()

        if not court or not case_type:
            raise HTTPException(
                status_code=404,
                detail="Court or case type not found"
            )

        # 2. Validate judge

        judge = db.query(Judge).filter(
            Judge.judge_id == data.judge_id
        ).first()

        if not judge:
            raise HTTPException(
                status_code=404,
                detail="Judge not found"
            )

        # 3. Validate courtroom

        courtroom = db.query(Courtroom).filter(
            Courtroom.courtroom_id == data.first_hearing.courtroom_id
        ).first()

        if not courtroom:
            raise HTTPException(
                status_code=404,
                detail="Courtroom not found"
            )

        if courtroom.court_id != data.court_id:
            raise HTTPException(
                status_code=400,
                detail="Courtroom does not belong to the selected court"
            )

        # 4. Check duplicate case number

        existing_case = db.query(Case).filter(
            Case.case_number == data.case_number
        ).first()

        if existing_case:
            raise HTTPException(
                status_code=409,
                detail="Case number already exists"
            )

        # 5. Check lawyer records

        for lawyer_data in data.lawyers:

            lawyer = db.query(Lawyer).filter(
                Lawyer.lawyer_id == lawyer_data.lawyer_id
            ).first()

            if not lawyer:
                raise HTTPException(
                    status_code=404,
                    detail=f"Lawyer {lawyer_data.lawyer_id} not found"
                )

        # 6. Create case

        case = Case(
            case_number=data.case_number,
            court_id=data.court_id,
            case_type_id=data.case_type_id,
            filed_by=current_user.user_id,
            title=data.title,
            filing_date=data.filing_date.date(),
            status=data.status
        )

        db.add(case)
        db.flush()

        # 7. Create parties and associations

        for party_data in data.parties:

            party = Party(
                party_name=party_data.party_name,
                party_type=party_data.party_type,
                contact_number=party_data.contact_number,
                address=party_data.address
            )

            db.add(party)
            db.flush()

            association = CaseParty(
                case_id=case.case_id,
                party_id=party.party_id,
                party_role=party_data.party_role
            )

            db.add(association)

        # 8. Associate lawyers

        for lawyer_data in data.lawyers:

            association = CaseLawyer(
                case_id=case.case_id,
                lawyer_id=lawyer_data.lawyer_id,
                representation_role=lawyer_data.representation_role
            )

            db.add(association)

        # 9. Create judge assignment

        assignment = CaseAssignment(
            case_id=case.case_id,
            judge_id=data.judge_id,
            assigned_date=data.filing_date.date()
        )

        db.add(assignment)

        # 10. Create first hearing

        hearing = Hearing(
            case_id=case.case_id,
            judge_id=data.judge_id,
            courtroom_id=data.first_hearing.courtroom_id,
            hearing_datetime=data.first_hearing.hearing_datetime,
            hearing_status="scheduled",
            hearing_notes=data.first_hearing.hearing_notes
        )

        db.add(hearing)

        # 11. Create initial status history

        from app.models.case_status_history import CaseStatusHistory

        history = CaseStatusHistory(
            case_id=case.case_id,
            updated_by=current_user.user_id,
            old_status=None,
            new_status=data.status
        )

        db.add(history)

        # 12. Audit logging

        log_action(
            db=db,
            user_id=current_user.user_id,
            action="REGISTER_CASE",
            entity_name="cases",
            record_id=case.case_id
        )

        # 13. Commit all database operations

        db.commit()
        db.refresh(case)

        return {
            "message": "Complete case registered successfully",
            "case_id": case.case_id,
            "case_number": case.case_number,
            "status": case.status
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Database constraint violation. Check the submitted information."
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Case registration failed"
        )