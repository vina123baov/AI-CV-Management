import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import type { Job } from "@/types/job";

export function JobApplyCard({
  job,
  onApply,
}: {
  job: Job;
  onApply: (job: Job) => void;
}) {
  return (
    <div className="bg-white border rounded-xl p-4 shadow-sm flex flex-col justify-between">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-900">
          {job.title}
        </h3>

        <div className="text-sm text-gray-500 flex flex-wrap gap-2">
          {job.level && <Badge variant="outline">{job.level}</Badge>}
          {job.department && <Badge variant="outline">{job.department}</Badge>}
          {job.location && <Badge variant="outline">{job.location}</Badge>}
        </div>

        {job.description && (
          <p className="text-sm text-gray-600 line-clamp-3 mt-2">
            {job.description}
          </p>
        )}
      </div>

      <Button
        className="mt-4 w-full"
        onClick={() => onApply(job)}
      >
        Ứng tuyển ngay
      </Button>
    </div>
  );
}
