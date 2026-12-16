from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, text
from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_log"

    audit_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_name = Column(String(100), nullable=False)
    record_id = Column(Integer, nullable=True)
    action_time = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))