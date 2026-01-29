"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, Layers, MapPin, Send } from "lucide-react";
import type { Job } from "@/types/job";

type Props = {
  job: Job;
  onViewDetail: (job: Job) => void;
  onApply: (job: Job) => void;
};

export function JobApplyCard({ job, onViewDetail, onApply }: Props) {
  return (
    <div
      onClick={() => onViewDetail(job)}
      className="
        group bg-white border rounded-xl p-5
        shadow-sm hover:shadow-md hover:border-blue-300
        transition cursor-pointer
        flex flex-col justify-between
      "
    >
      {/* HEADER */}
      <div className="space-y-2">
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
      <Button
        onClick={(e) => {
          e.stopPropagation();
          onApply(job);
        }}
        className="
          mt-5 w-full
          !bg-gradient-to-r from-blue-600 to-indigo-600
          hover:from-blue-700 hover:to-indigo-700
          !text-white !border-0
          flex items-center justify-center gap-2
        "
      >
        <Send className="w-4 h-4" />
        Ứng tuyển ngay
      </Button>
    </div>
  );
}
