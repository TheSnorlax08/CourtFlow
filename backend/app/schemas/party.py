from pydantic import BaseModel, ConfigDict
from typing import Optional


class PartyCreate(BaseModel):
    party_name: str
    party_type: Optional[str] = "individual"
    contact_number: Optional[str] = None
    address: Optional[str] = None


class PartyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    party_id: int
    party_name: str
    party_type: Optional[str]
    contact_number: Optional[str]
    address: Optional[str]