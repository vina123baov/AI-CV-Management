type InterviewStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "in_progress"
  | "reviewing"
  | "pending_review"
  | "completed"
  | "cancelled";

const INTERVIEW_STATUS_MAP: Record<
  InterviewStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Đang chờ",
    className: "bg-orange-100 text-orange-700 hover:bg-orange-100",
  },
  confirmed: {
    label: "Đã xác nhận",
    className: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  },
  in_progress: {
    label: "Đang phỏng vấn",
    className: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  },
  reviewing: {
    label: "Đang đánh giá",
    className: "bg-purple-100 text-purple-700 hover:bg-purple-100",
  },
  pending_review: {
    label: "Chờ đánh giá",
    className: "bg-purple-100 text-purple-700 hover:bg-purple-100",
  },
  completed: {
    label: "Hoàn thành",
    className: "bg-green-100 text-green-700 hover:bg-green-100",
  },
  rejected: {
    label: "Đã từ chối",
    className: "bg-red-100 text-red-700 hover:bg-red-100",
  },
  cancelled: {
    label: "Đã hủy",
    className: "bg-red-200 text-red-700 hover:bg-red-200",
  },
};

export const getInterviewStatusMap = (status?: string) => {
  if (!status) {
    return {
      label: "Không xác định",
      className: "bg-gray-100 text-gray-600 hover:bg-gray-100",
    };
  }

  if (status in INTERVIEW_STATUS_MAP) {
    return INTERVIEW_STATUS_MAP[status as InterviewStatus];
  }

  return {
    label: status,
    className: "bg-gray-100 text-gray-700 hover:bg-gray-100",
  };
};
