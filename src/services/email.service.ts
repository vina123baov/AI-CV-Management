// type SendInterviewInviteParams = {
//   to: string
//   templateName: string       
//   data: Record<string, any>  
// }

// export async function sendInterviewInviteMail(
//   params: SendInterviewInviteParams
// ) {
//   return fetch(`${import.meta.env.VITE_API_URL}/api/send-email-by-template`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       to: params.to,
//       template_name: params.templateName,
//       data: params.data,
//     }),
//   });
// }

type SendInterviewInviteParams = {
  to: string
  categoryId: string
  action: "create" | "edit" | "cancel" | "reminder"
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
      category_id: params.categoryId,
      action: params.action,
      data: params.data,
    }),
  })
}