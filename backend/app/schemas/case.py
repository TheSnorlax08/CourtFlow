from pydantic import BaseModel, ConfigDict
from datetime import date
from typing import Optional


class CaseCreate(BaseModel):
    case_number: str
    court_id: int
    case_type_id: int
    title: str
    filing_date: date
    status: str = "filed"


class CaseUpdate(BaseModel):
    case_number: Optional[str] = None
    court_id: Optional[int] = None
    case_type_id: Optional[int] = None
    title: Optional[str] = None
    filing_date: Optional[date] = None
    status: Optional[str] = None


class CaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    case_id: int
    case_number: str
    court_id: int
    case_type_id: int
    filed_by: int
    title: str
    filing_date: date
    status: str
