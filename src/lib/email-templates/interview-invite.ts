export function interviewInviteTemplate({
  fullName,
  interviewTime,
  format,
  location,
  interviewer,
}: {
  fullName: string
  interviewTime: string
  format: string
  location: string
  interviewer: string
}) {
  return `
    <div style="font-family: Arial, sans-serif; line-height:1.6">
      <h2 style="color:#2563eb">Thư mời phỏng vấn</h2>

      <p>Chào <b>${fullName}</b>,</p>

      <p>
        Chúng tôi mời bạn tham gia buổi phỏng vấn với thông tin sau:
      </p>

      <ul>
        <li><b>Thời gian:</b> ${interviewTime}</li>
        <li><b>Hình thức:</b> ${format}</li>
        <li><b>Địa điểm:</b> ${location || "Chưa có"}</li>
        <li><b>Người phỏng vấn:</b> ${interviewer}</li>
      </ul>

      <p>
        Vui lòng phản hồi email này nếu bạn có câu hỏi.
      </p>

      <br />
      <p>
        Trân trọng,<br />
        <b>SoftWorld Việt Na,</b>
      </p>
    </div>
  `
}
