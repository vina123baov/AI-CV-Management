"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import type { Job } from "@/types/job";

type Props = {
  job: Job | null;
  open: boolean;
  onClose: () => void;
  onApply: (job: Job) => void;
};

export function JobDetailDialog({
  job,
  open,
  onClose,
  onApply,
}: Props) {
  if (!job) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {job.title}
          </DialogTitle>

          <div className="flex flex-wrap gap-2 mt-2">
            {job.level && <Badge variant="outline">{job.level.name}</Badge>}
            {job.department && (
              <Badge variant="outline">{job.department.name}</Badge>
            )}
            {job.job_type && (
              <Badge variant="outline">{job.job_type.name}</Badge>
            )}
            {job.work_location && (
              <Badge variant="outline">{job.work_location.name}</Badge>
            )}
          </div>
        </DialogHeader>

        {job.description && (
          <Section title="Mô tả công việc">
            <p className="whitespace-pre-line">{job.description}</p>
          </Section>
        )}

        {job.requirements && (
          <Section title="Yêu cầu">
            <p className="whitespace-pre-line">{job.requirements}</p>
          </Section>
        )}

        {job.benefits && (
          <Section title="Quyền lợi">
            <p className="whitespace-pre-line">{job.benefits}</p>
          </Section>
        )}

        {job.mandatory_requirements && (
          <Section title="Yêu cầu bắt buộc">
            <p className="whitespace-pre-line">
              {job.mandatory_requirements}
            </p>
          </Section>
        )}

        {/* FOOTER */}
        <div className="sticky bottom-0 bg-white pt-4 border-t mt-6">
          <Button
            onClick={() => onApply(job)}
            className="
              w-full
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
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600">
        {title}
      </h3>
      {children}
    </section>
  );
}
