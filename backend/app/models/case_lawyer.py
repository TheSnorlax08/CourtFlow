from sqlalchemy import Column, Integer, String, ForeignKey, Date
from sqlalchemy.sql import func
from app.database import Base


class CaseLawyer(Base):
    __tablename__ = "case_lawyers"

    case_lawyer_id = Column(Integer, primary_key=True, index=True)

    case_id = Column(
        Integer,
        ForeignKey("cases.case_id"),
        nullable=False
    )

    lawyer_id = Column(
        Integer,
        ForeignKey("lawyers.lawyer_id"),
        nullable=False
    )

    representation_role = Column(String(100), nullable=False)

    assigned_date = Column(
        Date,
        server_default=func.current_date(),
        nullable=False
    )

    end_date = Column(Date, nullable=True)