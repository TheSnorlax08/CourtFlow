from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.case import Case
from app.schemas.case import CaseCreate, CaseUpdate, CaseResponse
from app.dependencies import get_current_user
from app.permissions import require_role
from sqlalchemy import or_
from app.services.audit_service import log_action

router = APIRouter(prefix="/cases", tags=["Case Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CaseResponse)
def create_case(
    data: CaseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    existing_case = db.query(Case).filter(
        Case.case_number == data.case_number
    ).first()

    if existing_case:
        raise HTTPException(400, "Case number already exists")

    new_case = Case(
        **data.model_dump(),
        filed_by=current_user.user_id
    )

    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    return new_case


@router.get("/")
def list_cases(
    search: str | None = None,
    status: str | None = None,
    court_id: int | None = None,
    case_type_id: int | None = None,
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Page must be positive and limit must be between 1 and 100"
        )

    query = db.query(Case)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Case.case_number.ilike(term),
                Case.title.ilike(term)
            )
        )

    if status:
        query = query.filter(Case.status == status)

    if court_id:
        query = query.filter(Case.court_id == court_id)

    if case_type_id:
        query = query.filter(Case.case_type_id == case_type_id)

    total = query.count()

    results = (
        query.order_by(Case.filing_date.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "cases": results
    }

@router.get("/{case_id}", response_model=CaseResponse)
def get_case(
    case_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    case = db.query(Case).filter(Case.case_id == case_id).first()

    if not case:
        raise HTTPException(404, "Case not found")

    return case


@router.put("/{case_id}", response_model=CaseResponse)
def update_case(
    case_id: int,
    data: CaseUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    case = db.query(Case).filter(
        Case.case_id == case_id
    ).first()

    if not case:
        raise HTTPException(404, "Case not found")

    update_data = data.model_dump(exclude_unset=True)

    # Check whether the updated case number already exists
    if "case_number" in update_data:
        existing_case = db.query(Case).filter(
            Case.case_number == update_data["case_number"],
            Case.case_id != case_id
        ).first()

        if existing_case:
            raise HTTPException(
                400,
                "Case number already exists"
            )

    # Apply only the fields supplied in the request
    for key, value in update_data.items():
        setattr(case, key, value)

    try:
        db.commit()
        db.refresh(case)
    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Unable to update case"
        )

    log_action(
        db=db,
        user_id=current_user.user_id,
        action="UPDATE",
        entity_name="cases",
        record_id=case.case_id
    )

    return case

@router.put("/{case_id}", response_model=CaseResponse)
def update_case(
    case_id: int,
    data: CaseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "clerk"))
):
    case = db.query(Case).filter(Case.case_id == case_id).first()

    if not case:
        raise HTTPException(404, "Case not found")

    for key, value in data.model_dump().items():
        setattr(case, key, value)

    db.commit()
    db.refresh(case)
    log_action(
    db=db,
    user_id=current_user.user_id,
    action="CREATE",
    entity_name="cases",
    record_id=case.case_id
)

    return case


@router.delete("/{case_id}")
def delete_case(
    case_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    case = db.query(Case).filter(Case.case_id == case_id).first()

    if not case:
        raise HTTPException(404, "Case not found")

    db.delete(case)
    db.commit()

    return {"message": "Case deleted successfully"}