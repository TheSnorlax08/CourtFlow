from sqlalchemy import Column, Integer, Text, DateTime, Boolean, ForeignKey, text
from app.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))
    is_read = Column(Boolean, default=False)