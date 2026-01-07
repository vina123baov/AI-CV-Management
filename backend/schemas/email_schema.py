from pydantic import BaseModel

class SendEmailByTemplateRequest(BaseModel):
    to: str
    template_name: str
    data: dict
