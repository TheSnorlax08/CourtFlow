from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.judge import Judge
from app.schemas.judge import JudgeCreate, JudgeResponse
from app.permissions import require_role
from app.dependencies import get_current_user

router = APIRouter(prefix="/judges", tags=["Judge Management"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=JudgeResponse)
def create_judge(
    data: JudgeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    judge = Judge(**data.model_dump())
    db.add(judge)
    db.commit()
    db.refresh(judge)
    return judge


@router.get("/", response_model=list[JudgeResponse])
def get_judges(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Judge).all()


@router.get("/{judge_id}", response_model=JudgeResponse)
def get_judge(
    judge_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    judge = db.query(Judge).filter(Judge.judge_id == judge_id).first()

    if not judge:
        raise HTTPException(404, "Judge not found")

    return judge