from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.case import Case
from app.models.case_status_history import CaseStatusHistory
from app.schemas.case_status import (
    CaseStatusUpdate,
    CaseStatusHistoryResponse
)
from app.dependencies import get_current_user
from app.permissions import require_role
from app.services.audit_service import log_action

router = APIRouter(
    prefix="/case-status",
    tags=["Case Status Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


ALLOWED_STATUSES = {
    "draft",
    "filed",
    "under_review",
    "pending",
    "hearing_scheduled",
    "disposed",
    "closed"
}


@router.put("/{case_id}")
def update_case_status(
    case_id: int,
    data: CaseStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    if data.status not in ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid case status")

    case = db.query(Case).filter(
        Case.case_id == case_id
    ).with_for_update().first()

    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    old_status = case.status

    if old_status == data.status:
        raise HTTPException(
            status_code=409,
            detail="Case already has this status"
        )

    try:
        history = CaseStatusHistory(
            case_id=case_id,
            updated_by=current_user.user_id,
            old_status=old_status,
            new_status=data.status
        )

        case.status = data.status
        db.add(history)

        log_action(
        db=db,
        user_id=current_user.user_id,
        action="UPDATE_STATUS",
        entity_name="cases",
        record_id=case_id
        )

        db.commit()
        return {
            "message": "Case status updated successfully",
            "old_status": old_status,
            "new_status": data.status
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update case status"
        )


@router.get("/{case_id}/history",
            response_model=list[CaseStatusHistoryResponse])
def get_case_status_history(
    case_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    case = db.query(Case).filter(
        Case.case_id == case_id
    ).first()

    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    return db.query(CaseStatusHistory).filter(
        CaseStatusHistory.case_id == case_id
    ).order_by(CaseStatusHistory.changed_at.desc()).all()
