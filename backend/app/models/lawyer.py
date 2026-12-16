from sqlalchemy import Column, Integer, String, ForeignKey
from app.database import Base


class Lawyer(Base):
    __tablename__ = "lawyers"

    lawyer_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        unique=True,
        nullable=False
    )
    bar_registration_no = Column(String(100), unique=True, nullable=False)
    specialization = Column(String(150))