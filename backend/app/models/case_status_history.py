from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, text
from app.database import Base


class CaseStatusHistory(Base):
    __tablename__ = "case_status_history"

    history_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    updated_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    old_status = Column(String(50))
    new_status = Column(String(50), nullable=False)
    changed_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))