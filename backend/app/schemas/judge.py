from pydantic import BaseModel, ConfigDict
from datetime import date


class JudgeCreate(BaseModel):
    user_id: int
    designation: str | None = None
    appointment_date: date | None = None


class JudgeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    judge_id: int
    user_id: int
    designation: str | None
    appointment_date: date | None