from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database import Base


class Judge(Base):
    __tablename__ = "judges"

    judge_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), unique=True, nullable=False)
    designation = Column(String(100))
    appointment_date = Column(Date)