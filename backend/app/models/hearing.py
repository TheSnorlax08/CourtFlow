from sqlalchemy import Column, Integer, DateTime, String, Text, ForeignKey
from app.database import Base


class Hearing(Base):
    __tablename__ = "hearings"

    hearing_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    judge_id = Column(Integer, ForeignKey("judges.judge_id"), nullable=False)
    courtroom_id = Column(Integer, ForeignKey("courtroom.courtroom_id"), nullable=False)
    hearing_datetime = Column(DateTime, nullable=False)
    hearing_status = Column(
        String(20),
        default="scheduled"
    )
    hearing_notes = Column(Text)