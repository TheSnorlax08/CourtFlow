from pydantic import BaseModel, ConfigDict
from datetime import datetime

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    document_id: int
    case_id: int
    uploaded_by: int
    document_name: str
    document_type: str | None
    file_path: str
    uploaded_at: datetime | None