from sqlalchemy import Column, Integer, String, Text
from app.database import Base


class Party(Base):
    __tablename__ = "parties"

    party_id = Column(Integer, primary_key=True, index=True)
    party_name = Column(String(150), nullable=False)
    party_type = Column(String(20))
    contact_number = Column(String(15))
    address = Column(Text)