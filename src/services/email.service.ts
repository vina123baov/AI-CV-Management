import { interviewInviteTemplate } from "@/lib/email-templates/interview-invite"

// type SendInterviewInviteParams = {
//   to: string
//   fullName: string
//   interviewTime: string
//   format: string
//   location: string
//   interviewer: string
//   subject?: string
// }

// export async function sendInterviewInviteMail(
//   params: SendInterviewInviteParams
// ) {
//   return fetch(`${import.meta.env.VITE_API_URL}/api/send-email`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       to: params.to,
//       subject: params.subject || "Email từ Công ty SoftWorld Việt Nam",
//       html: interviewInviteTemplate({
//         fullName: params.fullName,
//         interviewTime: params.interviewTime,
//         format: params.format,
//         location: params.location,
//         interviewer: params.interviewer,
//       }),
//     }),
//   });
// }

type SendInterviewInviteParams = {
  to: string
  templateName: string       
  data: Record<string, any>  
}

export async function sendInterviewInviteMail(
  params: SendInterviewInviteParams
) {
  return fetch(`${import.meta.env.VITE_API_URL}/api/send-email-by-template`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to: params.to,
      template_name: params.templateName,
      data: params.data,
    }),
  });
}
