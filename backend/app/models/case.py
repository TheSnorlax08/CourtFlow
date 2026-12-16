from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Enum, text
from app.database import Base


class Case(Base):
    __tablename__ = "cases"

    case_id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    case_number = Column(String(50), unique=True, nullable=False)

    court_id = Column(Integer, ForeignKey("court.court_id"), nullable=False)

    case_type_id = Column(Integer, ForeignKey("case_type.case_type_id"), nullable=False)

    filed_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)

    title = Column(String(255), nullable=False)

    filing_date = Column(Date, nullable=False)

    status = Column(
        Enum(
            "draft",
            "filed",
            "under_review",
            "pending",
            "hearing_scheduled",
            "hearing_completed",
            "on_hold",
            "disposed",
            "closed",
            "reopened"
        ),
        default="draft"
    )

    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))