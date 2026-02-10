from fastapi import APIRouter, HTTPException
from schemas.email_schema import SendEmailByTemplateRequest
from services.email_service import send_email_service
from services.email_template_service import (
    get_default_email_template,
    validate_template_variables,
    render_template
)

router = APIRouter(prefix="/api", tags=["Email"])

# @router.post("/send-email-by-template")
# async def send_email_by_template(payload: SendEmailByTemplateRequest):
#     template = get_email_template_by_name(payload.template_name)

#     validate_template_variables(
#         template["variables"],
#         payload.data
#     )

#     html = render_template(template["body"], payload.data)

#     send_email_service(
#         to=payload.to,
#         subject=template["subject"],
#         html=html
#     )

#     return {"success": True}

@router.post("/send-email-by-template")
async def send_email_by_template(payload: SendEmailByTemplateRequest):
    template = get_default_email_template(
        payload.category_id,
        payload.action
    )

    validate_template_variables(
        template["variables"],
        payload.data
    )

    html = render_template(template["body"], payload.data)

    send_email_service(
        to=payload.to,
        subject=template["subject"],
        html=html
    )

    return {"success": True}