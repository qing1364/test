"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import { WorkflowType } from "@prisma/client";

type UploadIntent = {
  asset: { id: string };
  upload: {
    method: string;
    url: string;
    headers: Record<string, string>;
    mode: "local" | "s3";
  };
};

export function UploadWorkflow({
  title = "新建服装上身任务",
  workflowType = WorkflowType.CLOTHING_TRY_ON
}: {
  title?: string;
  workflowType?: WorkflowType;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!file) {
      setError("请先选择一张服装图片");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const intentResponse = await fetch("/api/assets/upload-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          byteSize: file.size
        })
      });

      const intent = (await intentResponse.json()) as UploadIntent & {
        error?: { message: string };
      };

      if (!intentResponse.ok) {
        throw new Error(intent.error?.message ?? "申请上传失败");
      }

      const uploadResponse = await fetch(intent.upload.url, {
        method: intent.upload.method,
        headers: intent.upload.headers,
        body: file
      });

      if (!uploadResponse.ok) {
        throw new Error("上传源图失败");
      }

      if (intent.upload.mode === "s3") {
        await fetch(`/api/assets/${intent.asset.id}/upload`, { method: "POST" });
      }

      const jobResponse = await fetch("/api/generation-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceAssetId: intent.asset.id,
          workflowType
        })
      });

      const jobPayload = await jobResponse.json();
      if (!jobResponse.ok) {
        throw new Error(jobPayload?.error?.message ?? "创建生成任务失败");
      }

      router.push(`/jobs/${jobPayload.job.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "提交失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel action-panel">
      <div className="section-title">
        <div>
          <p className="eyebrow">Workflow Runner</p>
          <h2>{title}</h2>
        </div>
        <span className="status succeeded">已接入</span>
      </div>
      <div className="dropzone">
        <label className="form" style={{ justifyItems: "center" }}>
          <ImagePlus size={34} color="#2c7a64" />
          <strong>{file ? file.name : "上传服装参考图"}</strong>
          <span className="muted">支持 JPG、PNG、WEBP、GIF，默认 30 天缓存</span>
          <input
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            type="file"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
      </div>
      {error ? (
        <p className="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      ) : null}
      <button
        className="primary-button"
        disabled={loading}
        onClick={submit}
        style={{ marginTop: 14, width: "100%" }}
        type="button"
      >
        {loading ? <Loader2 size={18} /> : <Sparkles size={18} />}
        {loading ? "正在提交" : "提交生成"}
      </button>
    </div>
  );
}
