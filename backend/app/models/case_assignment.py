from sqlalchemy import Column, Integer, Date, ForeignKey
from app.database import Base


class CaseAssignment(Base):
    __tablename__ = "case_assignments"

    assignment_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    judge_id = Column(Integer, ForeignKey("judges.judge_id"), nullable=False)
    assigned_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)