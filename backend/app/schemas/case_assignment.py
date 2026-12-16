from pydantic import BaseModel, ConfigDict
from datetime import date

class CaseAssignmentCreate(BaseModel):
    case_id: int
    judge_id: int
    assigned_date: date

class CaseAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    assignment_id: int
    case_id: int
    judge_id: int
    assigned_date: date
    end_date: date | None