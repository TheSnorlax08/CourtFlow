from pydantic import BaseModel, ConfigDict

class CasePartyCreate(BaseModel):
    case_id: int
    party_id: int
    party_role: str

class CasePartyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    case_id: int
    party_id: int
    party_role: str