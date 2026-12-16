from pydantic import BaseModel, ConfigDict

class CaseLawyerCreate(BaseModel):
    case_id: int
    lawyer_id: int
    lawyer_role: str

class CaseLawyerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    case_id: int
    lawyer_id: int
    lawyer_role: str