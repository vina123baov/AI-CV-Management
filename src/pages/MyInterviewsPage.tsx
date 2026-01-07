"use client";

import dayjs from "dayjs";
import "dayjs/locale/vi";
import {
    CalendarDays,
    Clock,
    MapPin,
    User,
    CalendarX2,
    Mail,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMyInterviews } from "@/hooks/useMyInterviews";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabaseClient"
import { useEffect, useState } from "react";
import { getInterviewStatusMap } from "@/utils/status-interview";

dayjs.locale("vi");

const formatVietnameseDay = (date: string) => {
    const day = dayjs(date).day();
    return day === 0 ? "Chủ nhật" : `Thứ ${day + 1}`;
};

const formatDateTime = (date?: string | null) => {
    if (!date) return "Chưa xác định thời gian";
    return `${formatVietnameseDay(date)}, ${dayjs(date).format(
        "DD/MM/YYYY • HH:mm"
    )}`;
};

export default function MyInterviewsPage() {
    const { interviews: data, loading } = useMyInterviews();
    const [interviews, setInterviews] = useState(data);

    useEffect(() => {
        setInterviews(data);
    }, [data]);

    const updateInterviewStatus = async (
        interviewId: string,
        status: "confirmed" | "rejected"
    ) => {
        try {
            const { error } = await supabase
                .from("cv_interviews")
                .update({ status })
                .eq("id", interviewId);

            if (error) throw error;

            setInterviews((prev) =>
                prev.map((i) =>
                    i.id === interviewId ? { ...i, status } : i
                )
            );
        } catch (err) {
            console.error("Update interview status failed:", err);
        }
    };


    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-10 w-10 rounded-full border-2 border-gray-200 border-t-blue-500 animate-spin" />
                    <p className="text-sm text-muted-foreground">
                        Đang tải lịch phỏng vấn...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto px-4 py-6 lg:px-8 space-y-8">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Lịch phỏng vấn của tôi
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                    Các lịch phỏng vấn mà công ty đã sắp xếp cho bạn
                </p>
            </div>

            {interviews.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-gray-50/50 p-14 text-center">
                    <CalendarX2 className="h-12 w-12 text-muted-foreground/60" />
                    <p className="text-base font-medium">
                        Chưa có lịch phỏng vấn
                    </p>
                    <p className="text-sm text-muted-foreground max-w-md">
                        Khi nhà tuyển dụng tạo lịch phỏng vấn cho hồ sơ của bạn,
                        thông tin sẽ hiển thị tại đây.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {interviews.map((interview) => (
                    <Card
                        key={interview.id}
                        className="border border-gray-200 rounded-xl hover:shadow-md transition-all"
                    >
                        <CardHeader className="px-5 pt-5">
                            <CardTitle className="text-lg">
                                {interview.job?.title ?? "Vị trí không xác định"}
                            </CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-4 text-sm px-5 pb-5">
                            <div className="flex gap-3">
                                <User className="h-4 w-4 text-purple-500 mt-0.5" />
                                <div>
                                    <p className="font-medium">Ứng viên</p>
                                    <div className="flex items-center gap-2">
                                        <p className="text-muted-foreground">
                                            {interview.candidate?.full_name ?? "Không xác định"}
                                        </p>
                                        {interview.candidate?.email && (
                                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                ({interview.candidate.email})
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <CalendarDays className="h-4 w-4 text-blue-500 mt-0.5" />
                                <div>
                                    <p className="font-medium">Thời gian phỏng vấn</p>
                                    <p className="text-muted-foreground">
                                        {formatDateTime(interview.interview_date)}
                                    </p>
                                </div>
                            </div>

                            {interview.duration && (
                                <div className="flex gap-3">
                                    <Clock className="h-4 w-4 text-green-500 mt-0.5" />
                                    <div>
                                        <p className="font-medium">Thời lượng</p>
                                        <p className="text-muted-foreground">
                                            {interview.duration} phút
                                        </p>
                                    </div>
                                </div>
                            )}

                            {interview.location && (
                                <div className="flex gap-3">
                                    <MapPin className="h-4 w-4 text-orange-500 mt-0.5" />
                                    <div>
                                        <p className="font-medium">Địa điểm</p>
                                        <p className="text-muted-foreground">
                                            {interview.location}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {interview.interviewer && (
                                <div className="flex gap-3">
                                    <User className="h-4 w-4 text-indigo-500 mt-0.5" />
                                    <div>
                                        <p className="font-medium">Người phỏng vấn</p>
                                        <p className="text-muted-foreground">
                                            {interview.interviewer}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-wrap gap-2 pt-3 text-xs">
                                {interview.round && (
                                    <span className="rounded-md bg-gray-100 px-2 py-1">
                                        Vòng: {interview.round}
                                    </span>
                                )}
                                {interview.format && (
                                    <span className="rounded-md bg-gray-100 px-2 py-1">
                                        {interview.format}
                                    </span>
                                )}
                                {interview.status && getInterviewStatusMap(interview.status) && (
                                    <Badge className={getInterviewStatusMap(interview.status)!.className}>
                                        {getInterviewStatusMap(interview.status)!.label}
                                    </Badge>
                                )}
                            </div>

                            {interview.notes && (
                                <div className="pt-3 border-t">
                                    <p className="text-xs font-medium">Ghi chú</p>
                                    <p className="text-xs text-muted-foreground">
                                        {interview.notes}
                                    </p>
                                </div>
                            )}

                            {(!interview.status || interview.status === "pending") && (
                                <div className="pt-4 border-t flex gap-3">
                                    <button
                                        onClick={() =>
                                            updateInterviewStatus(interview.id, "confirmed")
                                        }
                                        className="cursor-pointer flex-1 rounded-lg bg-green-600 text-white py-2 text-sm font-medium hover:bg-green-700 transition"
                                    >
                                        Chấp nhận
                                    </button>

                                    <button
                                        onClick={() =>
                                            updateInterviewStatus(interview.id, "rejected")
                                        }
                                        className="cursor-pointer flex-1 rounded-lg border border-red-200 text-red-600 py-2 text-sm font-medium hover:bg-red-50 transition"
                                    >
                                        Từ chối
                                    </button>
                                </div>
                            )}

                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
