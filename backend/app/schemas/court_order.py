from pydantic import BaseModel, ConfigDict
from datetime import date


class CourtOrderCreate(BaseModel):
    case_id: int
    hearing_id: int | None = None
    judge_id: int
    order_description: str
    order_date: date


class CourtOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    order_id: int
    case_id: int
    hearing_id: int | None
    judge_id: int
    order_description: str
    order_date: date