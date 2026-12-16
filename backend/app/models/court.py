from sqlalchemy import Column, Integer, String
from app.database import Base


class Court(Base):
    __tablename__ = "court"

    court_id = Column(Integer, primary_key=True, index=True)
    court_name = Column(String(150), nullable=False)
    court_type = Column(String(100))
    location = Column(String(255))