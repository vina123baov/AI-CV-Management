export const TEMPLATE_PRESETS = {
  interview_invite: {
    name: "Thư mời phỏng vấn",
    subject: "Thư mời phỏng vấn từ Công ty SoftWorld Việt Nam",
    body: `
<div style="font-family: Arial, Helvetica, sans-serif; background-color: #f4f6f8; padding: 24px;">
  <div style="max-width: 600px; margin: auto; background-color: #ffffff; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #0f766e; color: #ffffff; padding: 20px;">
      <h2 style="margin:0;">📩 Thư Mời Phỏng Vấn</h2>
      <p style="margin:6px 0 0;font-size:14px;">Công ty SoftWorld Việt Nam</p>
    </div>

    <div style="padding:24px; font-size:14px; line-height:1.6;">
      <p>Chào <b>{{fullName}}</b>,</p>

      <p>
        Chúng tôi trân trọng mời bạn tham gia buổi <b>phỏng vấn</b> với thông tin sau:
      </p>

      <div style="background:#f0fdfa; padding:16px; margin:20px 0;">
        <p><b>🕒 Thời gian:</b> {{interviewTime}}</p>
        <p><b>💼 Hình thức:</b> {{format}}</p>
        <p><b>📍 Địa điểm:</b> {{location}}</p>
        <p><b>👤 Người phỏng vấn:</b> {{interviewer}}</p>
      </div>

      <p>Trân trọng,<br><b>Phòng Tuyển Dụng</b></p>
    </div>

    <div style="text-align:center;font-size:12px;color:#6b7280;padding:12px;">
      © {{year}} SoftWorld Việt Nam
    </div>
  </div>
</div>
    `.trim(),
    variables: {
      fullName: "",
      interviewTime: "",
      format: "",
      location: "",
      interviewer: "",
      year: ""
    }
  }
}
