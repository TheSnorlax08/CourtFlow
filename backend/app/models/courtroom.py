from sqlalchemy import Column, Integer, String, ForeignKey
from app.database import Base


class Courtroom(Base):
    __tablename__ = "courtroom"

    courtroom_id = Column(Integer, primary_key=True, index=True)
    court_id = Column(Integer, ForeignKey("court.court_id"), nullable=False)
    room_number = Column(String(30), nullable=False)
    room_name = Column(String(100))