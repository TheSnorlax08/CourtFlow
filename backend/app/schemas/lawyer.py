from pydantic import BaseModel, ConfigDict


class LawyerCreate(BaseModel):
    user_id: int
    bar_registration_no: str
    specialization: str | None = None


class LawyerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lawyer_id: int
    user_id: int
    bar_registration_no: str
    specialization: str | None