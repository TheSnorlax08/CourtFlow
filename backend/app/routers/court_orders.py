from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.court_order import CourtOrder
from app.models.case import Case
from app.models.judge import Judge
from app.models.hearing import Hearing
from app.schemas.court_order import CourtOrderCreate, CourtOrderResponse
from app.dependencies import get_current_user
from app.permissions import require_role

router = APIRouter(
    prefix="/court-orders",
    tags=["Court Orders Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CourtOrderResponse)
def create_court_order(
    data: CourtOrderCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "judge"))
):
    case = db.query(Case).filter(
        Case.case_id == data.case_id
    ).first()

    judge = db.query(Judge).filter(
        Judge.judge_id == data.judge_id
    ).first()

    if not case or not judge:
        raise HTTPException(status_code=404, detail="Case or judge not found")

    if data.hearing_id is not None:
        hearing = db.query(Hearing).filter(
            Hearing.hearing_id == data.hearing_id,
            Hearing.case_id == data.case_id
        ).first()

        if not hearing:
            raise HTTPException(
                status_code=404,
                detail="Hearing not found for this case"
            )

    order = CourtOrder(**data.model_dump())

    db.add(order)
    db.commit()
    db.refresh(order)

    return order


@router.get("/", response_model=list[CourtOrderResponse])
def list_court_orders(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(CourtOrder).all()


@router.get("/{order_id}", response_model=CourtOrderResponse)
def get_court_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    order = db.query(CourtOrder).filter(
        CourtOrder.order_id == order_id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Court order not found")

    return order