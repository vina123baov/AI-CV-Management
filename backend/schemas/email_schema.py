from pydantic import BaseModel

class SendEmailByTemplateRequest(BaseModel):
    to: str
    category_id: str
    action: str
    data: dict
