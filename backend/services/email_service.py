# import requests
# import os

# RESEND_API_KEY = os.getenv("RESEND_API_KEY")
# EMAIL_FROM = os.getenv("EMAIL_FROM")

# def send_interview_invite_email(
#     to: str,
#     subject: str,
#     html: str
# ):
#     response = requests.post(
#         "https://api.resend.com/emails",
#         headers={
#             "Authorization": f"Bearer {RESEND_API_KEY}",
#             "Content-Type": "application/json"
#         },
#         json={
#             "from": {"email": EMAIL_FROM},
#             "to": [to],
#             "subject": subject,
#             "html": html
#         }
#     )

#     response.raise_for_status()
#     return response.json()

#Sendgrid version
# import os
# import requests

# SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY")
# EMAIL_FROM = os.getenv("EMAIL_FROM")

# print("SENDGRID_API_KEY =", SENDGRID_API_KEY)
# print("EMAIL_FROM =", EMAIL_FROM)

# def send_interview_invite_email(
#     to: str,
#     subject: str,
#     html: str
# ):
#     if not SENDGRID_API_KEY:
#         raise Exception("SENDGRID_API_KEY not configured")

#     if not EMAIL_FROM:
#         raise Exception("EMAIL_FROM not configured")

#     response = requests.post(
#         "https://api.sendgrid.com/v3/mail/send",
#         headers={
#             "Authorization": f"Bearer {SENDGRID_API_KEY}",
#             "Content-Type": "application/json"
#         },
#         json={
#             "personalizations": [
#                 {
#                     "to": [{"email": to}],
#                     "subject": subject
#                 }
#             ],
#             "from": {"email": EMAIL_FROM},
#             "content": [
#                 {
#                     "type": "text/html",
#                     "value": html
#                 }
#             ]
#         },
#         timeout=10
#     )

#     if response.status_code not in (200, 202):
#         raise Exception(f"SendGrid error {response.status_code}: {response.text}")

#     return {"status": "sent"}

# NodeMailer version
import smtplib
import os
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

EMAIL_HOST = os.getenv("EMAIL_HOST")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", 587))
EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")

print("EMAIL_HOST =", EMAIL_HOST)
print("EMAIL_PORT =", EMAIL_PORT)
print("EMAIL_USER =", EMAIL_USER)

def send_email_service(
    to: str,
    subject: str,
    html: str
):
    if not EMAIL_USER or not EMAIL_PASSWORD:
        raise Exception("Email credentials not configured")

    msg = MIMEMultipart("alternative")
    msg["From"] = EMAIL_USER
    msg["To"] = to
    msg["Subject"] = subject

    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
        server.starttls()
        server.login(EMAIL_USER, EMAIL_PASSWORD)
        server.sendmail(EMAIL_USER, to, msg.as_string())
