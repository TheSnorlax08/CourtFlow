from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date

from app.database import SessionLocal
from app.models.case_assignment import CaseAssignment
from app.models.judge import Judge
from app.models.case import Case
from app.schemas.case_assignment import (
    CaseAssignmentCreate,
    CaseAssignmentResponse
)
from app.permissions import require_role
from app.dependencies import get_current_user

router = APIRouter(
    prefix="/case-assignments",
    tags=["Judge Assignments"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CaseAssignmentResponse)
def assign_judge(
    data: CaseAssignmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    case = db.query(Case).filter(
        Case.case_id == data.case_id
    ).first()

    judge = db.query(Judge).filter(
        Judge.judge_id == data.judge_id
    ).first()

    if not case or not judge:
        raise HTTPException(status_code=404, detail="Case or judge not found")

    active_assignment = db.query(CaseAssignment).filter(
        CaseAssignment.case_id == data.case_id,
        CaseAssignment.end_date.is_(None)
    ).first()

    if active_assignment:
        raise HTTPException(
            status_code=409,
            detail="This case already has an active judge. Reassign it first."
        )

    assignment = CaseAssignment(**data.model_dump())
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    return assignment


@router.post("/reassign/{case_id}/{new_judge_id}")
def reassign_judge(
    case_id: int,
    new_judge_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    active_assignment = db.query(CaseAssignment).filter(
        CaseAssignment.case_id == case_id,
        CaseAssignment.end_date.is_(None)
    ).first()

    if not active_assignment:
        raise HTTPException(status_code=404, detail="No active assignment found")

    judge = db.query(Judge).filter(
        Judge.judge_id == new_judge_id
    ).first()

    if not judge:
        raise HTTPException(status_code=404, detail="Judge not found")

    if active_assignment.judge_id == new_judge_id:
        raise HTTPException(status_code=409, detail="Judge is already assigned")

    today = date.today()

    if active_assignment.assigned_date > today:
        raise HTTPException(status_code=400, detail="Invalid assignment date")

    active_assignment.end_date = today

    new_assignment = CaseAssignment(
        case_id=case_id,
        judge_id=new_judge_id,
        assigned_date=today
    )

    db.add(new_assignment)
    db.commit()

    return {"message": "Judge reassigned successfully"}


@router.get("/", response_model=list[CaseAssignmentResponse])
def list_assignments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(CaseAssignment).all()