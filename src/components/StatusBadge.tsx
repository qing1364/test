import { JobStatus } from "@prisma/client";

const labels: Record<JobStatus, string> = {
  QUEUED: "排队中",
  RUNNING: "运行中",
  SUCCEEDED: "已完成",
  FAILED: "失败",
  EXPIRED: "已过期"
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const className =
    status === "FAILED"
      ? "status failed"
      : status === "SUCCEEDED"
        ? "status succeeded"
        : "status";

  return <span className={className}>{labels[status]}</span>;
}
