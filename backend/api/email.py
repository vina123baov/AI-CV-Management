from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.email_service import send_email_service

router = APIRouter(prefix="/api", tags=["Email"])

class SendEmailRequest(BaseModel):
    to: str
    subject: str
    html: str

@router.post("/send-email")
async def send_email(data: SendEmailRequest):
    try:
        send_email_service(
            to=data.to,
            subject=data.subject,
            html=data.html
        )

        return {
            "success": True,
            "message": f"Email sent to {data.to}"
        }

    except Exception as e:
        print("❌ SEND EMAIL ERROR:", e)
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
