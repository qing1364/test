"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";

export function RetryJobButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function retry() {
    setLoading(true);
    await fetch(`/api/admin/generation-jobs/${jobId}/retry`, { method: "POST" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button className="ghost-button" disabled={loading} onClick={retry} type="button">
      <RotateCw size={17} />
      {loading ? "重试中" : "重试任务"}
    </button>
  );
}
