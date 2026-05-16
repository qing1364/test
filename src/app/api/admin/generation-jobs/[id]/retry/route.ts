import { JobStatus } from "@prisma/client";
import { getApiContext, isPlatformAdmin } from "@/lib/auth";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { enqueueGenerationJob } from "@/lib/queue";
import { reserveGenerationQuota } from "@/lib/quota";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context || !isPlatformAdmin(context.membership.role)) {
      return jsonError("无权重试任务", 403, "FORBIDDEN");
    }

    const { id } = await params;
    const job = await prisma.generationJob.findUnique({ where: { id } });
    if (!job) return jsonError("任务不存在", 404, "NOT_FOUND");
    if (job.status !== JobStatus.FAILED) {
      return jsonError("只有失败任务可以重试", 409, "JOB_NOT_RETRYABLE");
    }

    const updated = await prisma.$transaction(async (tx) => {
      await reserveGenerationQuota(tx, job.organizationId, job.id);
      return tx.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.QUEUED,
          errorCode: null,
          errorMessage: null,
          startedAt: null,
          finishedAt: null
        }
      });
    });

    await enqueueGenerationJob(job.id);
    return jsonOk({ job: updated });
  } catch (error) {
    return handleRouteError(error);
  }
}
