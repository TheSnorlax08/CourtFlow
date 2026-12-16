from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, case, distinct
from datetime import date

from app.database import get_db
from app.dependencies import get_current_user

from app.models.case import Case
from app.models.hearing import Hearing
from app.models.judge import Judge
from app.models.user import User
from app.models.court import Court
from app.models.case_type import CaseType
from app.models.case_assignment import CaseAssignment

router = APIRouter(
    prefix="/reports",
    tags=["Reports & Analytics"]
)


# 1. CASE STATISTICS

@router.get("/case-statistics")
def case_statistics(
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Case)

    if start_date:
        query = query.filter(Case.filing_date >= start_date)

    if end_date:
        query = query.filter(Case.filing_date <= end_date)

    total = query.count()

    statuses = {
        "pending": 0,
        "filed": 0,
        "hearing_scheduled": 0,
        "hearing_completed": 0,
        "disposed": 0,
        "closed": 0,
        "reopened": 0,
        "under_review": 0,
        "on_hold": 0,
        "draft": 0
    }

    results = (
        query.with_entities(
            Case.status,
            func.count(Case.case_id)
        )
        .group_by(Case.status)
        .all()
    )

    for status, count in results:
        statuses[status] = count

    return {
        "total_cases": total,
        "pending_cases": statuses["pending"],
        "disposed_cases": statuses["disposed"] + statuses["closed"],
        "reopened_cases": statuses["reopened"],
        "status_breakdown": statuses
    }


# 2. CASE TYPE ANALYSIS

@router.get("/case-types")
def case_type_report(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    results = (
        db.query(
            CaseType.type_name,
            func.count(Case.case_id).label("total_cases")
        )
        .outerjoin(
            Case,
            Case.case_type_id == CaseType.case_type_id
        )
        .group_by(
            CaseType.case_type_id,
            CaseType.type_name
        )
        .all()
    )

    return [
        {
            "case_type": item.type_name,
            "total_cases": item.total_cases
        }
        for item in results
    ]


# 3. HEARING STATISTICS

@router.get("/hearing-statistics")
def hearing_statistics(
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Hearing)

    if start_date:
        query = query.filter(
            func.date(Hearing.hearing_datetime) >= start_date
        )

    if end_date:
        query = query.filter(
            func.date(Hearing.hearing_datetime) <= end_date
        )

    results = (
        query.with_entities(
            Hearing.hearing_status,
            func.count(Hearing.hearing_id)
        )
        .group_by(Hearing.hearing_status)
        .all()
    )

    breakdown = {
        "scheduled": 0,
        "completed": 0,
        "adjourned": 0,
        "cancelled": 0
    }

    for status, count in results:
        breakdown[status] = count

    return {
        "total_hearings": sum(breakdown.values()),
        "status_breakdown": breakdown
    }


# 4. MONTHLY CASE FILING TRENDS

@router.get("/monthly-trends")
def monthly_trends(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    results = (
        db.query(
            func.date_format(
                Case.filing_date, "%Y-%m"
            ).label("month"),
            func.count(Case.case_id).label("total_cases")
        )
        .group_by("month")
        .order_by("month")
        .all()
    )

    return [
        {
            "month": item.month,
            "total_cases": item.total_cases
        }
        for item in results
    ]


# 5. JUDGE WORKLOAD

@router.get("/judge-workload")
def judge_workload(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    results = (
        db.query(
            Judge.judge_id,
            User.full_name,
            Judge.designation,
            func.count(distinct(CaseAssignment.case_id)).label(
                "assigned_cases"
            ),
            func.count(distinct(Hearing.hearing_id)).label(
                "total_hearings"
            )
        )
        .join(User, User.user_id == Judge.user_id)
        .outerjoin(
            CaseAssignment,
            CaseAssignment.judge_id == Judge.judge_id
        )
        .outerjoin(
            Hearing,
            Hearing.judge_id == Judge.judge_id
        )
        .group_by(
            Judge.judge_id,
            User.full_name,
            Judge.designation
        )
        .all()
    )

    return [
        {
            "judge_id": item.judge_id,
            "judge_name": item.full_name,
            "designation": item.designation,
            "assigned_cases": item.assigned_cases,
            "total_hearings": item.total_hearings
        }
        for item in results
    ]


# 6. COURT PERFORMANCE

@router.get("/court-performance")
def court_performance(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    results = (
        db.query(
            Court.court_id,
            Court.court_name,
            func.count(Case.case_id).label("total_cases"),
            func.sum(
                case(
                    (
                        Case.status.in_(["disposed", "closed"]),
                        1
                    ),
                    else_=0
                )
            ).label("disposed_cases")
        )
        .outerjoin(
            Case,
            Case.court_id == Court.court_id
        )
        .group_by(
            Court.court_id,
            Court.court_name
        )
        .all()
    )

    return [
        {
            "court_id": item.court_id,
            "court_name": item.court_name,
            "total_cases": item.total_cases,
            "disposed_cases": item.disposed_cases or 0
        }
        for item in results
    ]