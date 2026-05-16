import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { JobStatus } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { JobPoller } from "@/components/JobPoller";
import { RetryJobButton } from "@/components/RetryJobButton";
import { StatusBadge } from "@/components/StatusBadge";
import { getAgentByWorkflowType } from "@/lib/agents";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export default async function JobDetailPage({ params }: Params) {
  const { membership, organization } = await getActiveMembership();
  const { id } = await params;
  const job = await prisma.generationJob.findFirst({
    where: { id, organizationId: organization.id },
    include: {
      sourceAsset: true,
      resultAssets: true
    }
  });

  if (!job) notFound();

  const active = ["QUEUED", "RUNNING"].includes(job.status);
  const agent = getAgentByWorkflowType(job.workflowType);

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <JobPoller active={active} />
      <main className="page">
        <div className="page-header">
          <div>
            <p className="eyebrow">{agent?.name ?? "生成任务"}</p>
            <h1>{job.sourceAsset.fileName}</h1>
            <p className="muted">任务 ID：{job.id}</p>
          </div>
          <Link className="ghost-button" href="/dashboard">
            <ArrowLeft size={17} />
            返回总览
          </Link>
        </div>

        <section className="metric-grid compact">
          <div className="metric-card">
            <span className="muted">任务状态</span>
            <strong>
              <StatusBadge status={job.status as JobStatus} />
            </strong>
          </div>
          <div className="metric-card">
            <span className="muted">工作流版本</span>
            <strong style={{ fontSize: 18 }}>{job.workflowVersion}</strong>
          </div>
          <div className="metric-card">
            <span className="muted">运行耗时</span>
            <strong>
              {job.startedAt && job.finishedAt
                ? `${Math.round((job.finishedAt.getTime() - job.startedAt.getTime()) / 1000)}s`
                : active
                  ? "进行中"
                  : "-"}
            </strong>
          </div>
        </section>

        {job.errorMessage ? (
          <section className="alert" style={{ marginBottom: 16 }}>
            {job.errorMessage}
          </section>
        ) : null}

        <section className="grid grid-2">
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Input</p>
                <h2>源图</h2>
              </div>
            </div>
            <img
              alt="源图"
              src={`/api/assets/${job.sourceAsset.id}/upload`}
              style={{ width: "100%", borderRadius: 8, border: "1px solid var(--line)" }}
            />
            <p className="muted" style={{ marginTop: 12 }}>
              过期时间：{job.sourceAsset.expiresAt.toLocaleString("zh-CN")}
            </p>
          </div>

          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Output</p>
                <h2>生成结果</h2>
              </div>
            </div>
            {job.generatedImage ? (
              <img
                alt="生成图片"
                src={job.generatedImage}
                style={{ width: "100%", borderRadius: 8, border: "1px solid var(--line)" }}
              />
            ) : (
              <p className="muted">图片结果尚未返回。</p>
            )}
            <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
              {job.videoUrl ? (
                <a className="primary-button" href={job.videoUrl} target="_blank">
                  <Download size={17} />
                  下载视频
                </a>
              ) : null}
              {isPlatformAdmin(membership.role) && job.status === "FAILED" ? (
                <RetryJobButton jobId={job.id} />
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
