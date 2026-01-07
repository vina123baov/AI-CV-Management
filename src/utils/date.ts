export const formatDateTimeVN = (dateString?: string | null): string => {
  if (!dateString) return "Chưa cập nhật";

  const date = new Date(dateString);
  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};