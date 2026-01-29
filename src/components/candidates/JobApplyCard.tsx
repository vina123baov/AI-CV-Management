"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, CheckCircle2, Eye, Layers, MapPin, Send } from "lucide-react";
import type { Job } from "@/types/job";

interface JobApplyCardProps {
  job: Job;
  onViewDetail: (job: Job) => void;
  selected?: boolean;
  onToggleSelect?: (job: Job) => void;
  onApply: (job: Job) => void;
}

export function JobApplyCard({ job, onViewDetail, onApply, selected, onToggleSelect }: JobApplyCardProps) {
  return (
    <div
      onClick={() => onToggleSelect?.(job)}
      className={`
        relative group cursor-pointer
        rounded-xl p-5
        flex flex-col justify-between
        transition-all duration-200

        ${selected
              ? "bg-blue-50 border border-blue-400 shadow-md"
              : "bg-white border shadow-sm hover:shadow-md hover:border-blue-300"}
      `}
    >
      {/* HEADER */}
      <div className="space-y-2">
        {selected && (
          <div className="absolute top-3 right-3">
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
          </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
          {job.title}
        </h3>

        <div className="flex flex-wrap gap-2 text-xs">
          {job.level && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              {job.level.name}
            </Badge>
          )}

          {job.department && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Briefcase className="w-3 h-3" />
              {job.department.name}
            </Badge>
          )}

          {job.work_location && (
            <Badge variant="outline" className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {job.work_location.name}
            </Badge>
          )}
        </div>

        {job.description && (
          <p className="text-sm text-gray-600 line-clamp-3 mt-3">
            {job.description}
          </p>
        )}
      </div>

      {/* APPLY */}
      <div className="flex gap-3 mt-5">
        <Button
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetail(job);
          }}
          className="
          flex-1
          !border-gray-300 !text-gray-700
          hover:!bg-gray-100 hover:!border-gray-400
          flex items-center justify-center gap-2
          transition-all
        "
        >
          <Eye className="w-4 h-4" />
          Xem chi tiết
        </Button>

        <Button
          onClick={(e) => {
            e.stopPropagation();
            onApply(job);
          }}
          className="
            flex-1
            !bg-gradient-to-r !from-blue-600 !to-indigo-600
            hover:!from-blue-700 hover:!to-indigo-700
            !text-white !border-0
            shadow-md hover:shadow-lg
            flex items-center justify-center gap-2
            transition-all
          "
        >
          <Send className="w-4 h-4" />
          Ứng tuyển ngay
        </Button>
      </div>

    </div>
  );
}
