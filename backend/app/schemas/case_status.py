from pydantic import BaseModel, ConfigDict
from datetime import datetime

class CaseStatusUpdate(BaseModel):
    status: str

class CaseStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    history_id: int
    case_id: int
    updated_by: int
    old_status: str | None
    new_status: str
    changed_at: datetime | None