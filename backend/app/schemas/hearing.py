from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Literal


class HearingCreate(BaseModel):
    case_id: int
    judge_id: int
    courtroom_id: int
    hearing_datetime: datetime
    hearing_status: str = "scheduled"
    hearing_notes: str | None = None


class HearingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    hearing_id: int
    case_id: int
    judge_id: int
    courtroom_id: int
    hearing_datetime: datetime
    hearing_status: str
    hearing_notes: str | None

class HearingStatusUpdate(BaseModel):
    hearing_status: Literal[
        "scheduled",
        "completed",
        "adjourned",
        "cancelled"
    ]