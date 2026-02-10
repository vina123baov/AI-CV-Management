"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    Trash2,
    CheckCircle2,
    FileText,
    UserX,
    Edit,
    Brain,
    Calendar,
} from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";

const getInitials = (name?: string) => {
    if (!name) return "NA";
    return name
        .trim()
        .split(/\s+/)
        .map(word => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
};

const formatDate = (date?: string) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("vi-VN");
};

export default function CandidateDetail({
    candidate,
    onDeleteCV,
    onEditCandidate,
}: {
    candidate: any;
    onDeleteCV: () => void;
    onEditCandidate?: () => void;
}) {
    const data = Array.isArray(candidate) ? candidate[0] : candidate;
    const [showInterviewDialog, setShowInterviewDialog] = useState(false);
    const hasInterview = data.cv_interviews?.length > 0;

    const handleDeleteClick = () => {
        if (hasInterview) {
            setShowInterviewDialog(true);
            return;
        }

        onDeleteCV();
    };

    if (!data) {
        return (
            <div className="flex flex-col items-center justify-center h-[70vh] text-gray-400 gap-3">
                <div className="h-14 w-14 rounded-full bg-gray-100 flex items-center justify-center">
                    <UserX className="w-7 h-7" />
                </div>

                <p className="text-sm font-medium">Không tìm thấy thông tin CV của tôi</p>
                <p className="text-xs">CV có thể đã bị xóa hoặc không tồn tại</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-sm border p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[77vh]">

                <div className="border rounded-lg overflow-hidden bg-gray-50">
                    {data.cv_url ? (
                        <iframe
                            src={`${data.cv_url}#toolbar=0`}
                            className="w-full h-full"
                            title="CV Preview"
                        />
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-gray-500">
                            <FileText className="w-12 h-12 mb-3" />
                            <p>Ứng viên chưa upload CV</p>
                        </div>
                    )}
                </div>

                <div className="flex flex-col overflow-y-auto pr-2 space-y-6">

                    <div className="sticky top-0 z-10 bg-white border-b pb-4 pt-2">
                        <div className="flex items-center gap-4">
                            <Avatar className="h-10 w-10 border-2 border-blue-200">
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                                    {getInitials(data.full_name)}
                                </AvatarFallback>
                            </Avatar>

                            <div className="flex-1">
                                <h2 className="text-xl font-bold">{data.full_name}</h2>
                                <p className="text-sm text-gray-500">{data.email || "N/A"}</p>

                                <div className="flex items-center gap-2 mt-1">
                                    {data.mandatory_requirements_met && (
                                        <Badge className="mt-1 bg-green-100 text-green-700 inline-flex items-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" />
                                            Đáp ứng yêu cầu
                                        </Badge>
                                    )}

                                    {hasInterview && (
                                        <Badge className="mt-1 bg-blue-100 text-blue-700 inline-flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            Đã có lịch phỏng vấn
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <section className="space-y-4">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                            Thông tin cá nhân
                        </h3>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <InfoItem label="Số điện thoại" value={data.phone_number} />
                            <InfoItem label="Địa chỉ" value={data.address} />
                            <InfoItem label="Trường học" value={data.university} />
                            <InfoItem label="Học vấn" value={data.education} />
                            <InfoItem label="Kinh nghiệm" value={data.experience} />
                        </div>
                    </section>

                    <hr className="border-gray-200" />

                    <section className="space-y-4">
                        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                            Thông tin ứng tuyển
                        </h3>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <InfoItem
                                label="Ngày ứng tuyển"
                                value={formatDate(data.created_at)}
                            />
                            <InfoItem
                                label="Nguồn"
                                value={data.cv_sources?.channel || "N/A"}
                            />

                        </div>

                        <div>
                            <label className="text-gray-500 font-medium">Vị trí ứng tuyển</label>
                            <div className="mt-2 space-y-1">
                                {data.cv_candidate_jobs?.length ? (
                                    data.cv_candidate_jobs.map((cj: any) => (
                                        <div
                                            key={cj.job_id}
                                            className="flex items-center gap-2 text-gray-900"
                                        >
                                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                            <span>
                                                {cj.cv_jobs.title}
                                                {cj.cv_jobs.level && (
                                                    <span className="text-gray-500">
                                                        {" "}({cj.cv_jobs?.level?.name})
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <span className="text-gray-400">N/A</span>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="text-gray-500 font-medium">Kỹ năng</label>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {data.cv_candidate_skills?.length ? (
                                    data.cv_candidate_skills.map((s: any) => (
                                        <Badge
                                            key={s.cv_skills.id}
                                            variant="secondary"
                                            className="rounded-md px-3 py-1"
                                        >
                                            {s.cv_skills.name}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-gray-400">Chưa có</span>
                                )}
                            </div>
                        </div>
                    </section>

                    <div className="sticky bottom-0 bg-white border-t pt-4 pb-4 mt-6">
                        <div className="flex gap-3">
                            <Button
                                variant="outline"
                                className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                                onClick={onEditCandidate}
                            >
                                <Edit className="w-4 h-4 mr-2" />
                                Chỉnh sửa thông tin
                            </Button>

                            <Button
                                className="flex-1 !bg-red-600 !text-white !hover:bg-red-700 !active:bg-red-800 !border !border-red-600 !shadow-sm !transition-colors"
                                onClick={handleDeleteClick}
                            >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Xóa CV
                            </Button>
                        </div>
                    </div>
                </div>
                <Dialog open={showInterviewDialog} onOpenChange={setShowInterviewDialog}>
                    <DialogContent className="max-w-md">
                        <DialogHeader>
                            <DialogTitle className="text-red-600">
                                Không thể xóa CV
                            </DialogTitle>
                        </DialogHeader>

                        <div className="text-sm text-gray-600 leading-relaxed">
                            Ứng viên này <strong>đã được lên lịch phỏng vấn</strong>.
                            <br />
                            Bạn không thể xóa <strong>CV</strong> này.
                        </div>

                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setShowInterviewDialog(false)}
                            >
                                Đã hiểu
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

            </div>
        </div>
    );
}

function InfoItem({
    label,
    value,
}: {
    label: string;
    value?: string | null;
}) {
    return (
        <div>
            <label className="text-gray-500 font-medium">{label}</label>
            <p className="text-gray-900">{value || "N/A"}</p>
        </div>
    );
}
