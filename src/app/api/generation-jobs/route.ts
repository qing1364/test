import { NextRequest } from "next/server";
import { z } from "zod";
import { JobStatus, WorkflowType } from "@prisma/client";
import { getApiContext } from "@/lib/auth";
import { env } from "@/lib/env";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { enqueueGenerationJob } from "@/lib/queue";
import { reserveGenerationQuota } from "@/lib/quota";
import { prisma } from "@/lib/prisma";

const createJobSchema = z.object({
  sourceAssetId: z.string().min(1),
  workflowType: z.nativeEnum(WorkflowType).default(WorkflowType.CLOTHING_TRY_ON)
});

export async function GET() {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const jobs = await prisma.generationJob.findMany({
      where: { organizationId: context.organization.id },
      include: {
        sourceAsset: true,
        resultAssets: true
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    return jsonOk({ jobs });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const body = createJobSchema.parse(await request.json());
    const sourceAsset = await prisma.asset.findFirst({
      where: {
        id: body.sourceAssetId,
        organizationId: context.organization.id,
        status: "READY"
      }
    });

    if (!sourceAsset) {
      return jsonError("源图不存在或尚未上传完成", 404, "SOURCE_ASSET_NOT_READY");
    }

    const job = await prisma.$transaction(async (tx) => {
      const created = await tx.generationJob.create({
        data: {
          organizationId: context.organization.id,
          createdById: context.user.id,
          sourceAssetId: sourceAsset.id,
          workflowType: body.workflowType,
          workflowVersion: env.DIFY_WORKFLOW_VERSION,
          status: JobStatus.QUEUED
        }
      });

      await reserveGenerationQuota(tx, context.organization.id, created.id);
      await tx.auditLog.create({
        data: {
          organizationId: context.organization.id,
          actorUserId: context.user.id,
          action: "generation_job.created",
          targetType: "GenerationJob",
          targetId: created.id,
          metadata: { workflowType: body.workflowType }
        }
      });

      return created;
    });

    await enqueueGenerationJob(job.id);
    return jsonOk({ job }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
