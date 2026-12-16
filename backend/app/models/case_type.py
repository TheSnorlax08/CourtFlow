from sqlalchemy import Column, Integer, String, Text
from app.database import Base


class CaseType(Base):
    __tablename__ = "case_type"

    case_type_id = Column(Integer, primary_key=True, index=True)
    type_name = Column(String(100), unique=True, nullable=False)
    description = Column(Text)