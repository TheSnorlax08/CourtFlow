from sqlalchemy import Column, Integer, String, ForeignKey
from app.database import Base


class CaseParty(Base):
    __tablename__ = "case_parties"

    case_party_id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.case_id"), nullable=False)
    party_id = Column(Integer, ForeignKey("parties.party_id"), nullable=False)
    party_role = Column(
        String(20),
        nullable=False
    )