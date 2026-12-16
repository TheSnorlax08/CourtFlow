from sqlalchemy import Column, Integer, Date, ForeignKey, Text
from app.database import Base


class CourtOrder(Base):
    __tablename__ = "court_orders"

    order_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    hearing_id = Column(Integer, ForeignKey("hearings.hearing_id"), nullable=True)
    judge_id = Column(Integer, ForeignKey("judges.judge_id"), nullable=False)
    order_description = Column(Text, nullable=False)
    order_date = Column(Date, nullable=False)