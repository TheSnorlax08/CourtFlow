from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, text
from app.database import Base


class Document(Base):
    __tablename__ = "documents"

    document_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    uploaded_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    document_name = Column(String(255), nullable=False)
    document_type = Column(String(100))
    file_path = Column(String(500), nullable=False)
    uploaded_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))