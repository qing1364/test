import { AssetKind, JobStatus } from "@prisma/client";
import { uploadFileToDify, runClothingWorkflow, extractWorkflowOutputs } from "@/lib/dify";
import { prisma } from "@/lib/prisma";
import { consumeGenerationQuota, releaseGenerationQuota } from "@/lib/quota";
import { createResultAsset, readAssetBytes } from "@/lib/storage";

export async function processGenerationJob(jobId: string) {
  const job = await prisma.generationJob.findUnique({
    where: { id: jobId },
    include: {
      organization: true,
      createdBy: true,
      sourceAsset: true
    }
  });

  if (!job) {
    throw new Error(`Generation job not found: ${jobId}`);
  }

  if (job.status !== JobStatus.QUEUED && job.status !== JobStatus.FAILED) {
    return;
  }

  await prisma.generationJob.update({
    where: { id: job.id },
    data: {
      status: JobStatus.RUNNING,
      startedAt: new Date(),
      errorCode: null,
      errorMessage: null
    }
  });

  try {
    const { asset, bytes } = await readAssetBytes(job.sourceAssetId);
    const difyUser = `${job.organization.slug}:${job.createdBy.email}`;
    const uploaded = await uploadFileToDify({
      bytes,
      fileName: asset.fileName,
      contentType: asset.contentType,
      user: difyUser
    });

    const response = await runClothingWorkflow({
      uploadFileId: uploaded.id,
      user: difyUser
    });

    const outputs = extractWorkflowOutputs(response);

    if (!outputs.videoUrl) {
      throw new Error("Dify 工作流未返回视频链接 video_url/视频链接");
    }

    if (outputs.imageUrl) {
      await createResultAsset({
        organizationId: job.organizationId,
        jobId: job.id,
        kind: AssetKind.GENERATED_IMAGE,
        fileName: "generated-image.png",
        contentType: "image/png",
        publicUrl: outputs.imageUrl
      });
    }

    await createResultAsset({
      organizationId: job.organizationId,
      jobId: job.id,
      kind: AssetKind.GENERATED_VIDEO,
      fileName: "generated-video.mp4",
      contentType: "video/mp4",
      publicUrl: outputs.videoUrl
    });

    await prisma.$transaction(async (tx) => {
      await tx.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.SUCCEEDED,
          difyTaskId: outputs.taskId,
          difyRunId: outputs.workflowRunId,
          generatedImage: outputs.imageUrl,
          videoUrl: outputs.videoUrl,
          finishedAt: new Date()
        }
      });
      await consumeGenerationQuota(tx, job.organizationId, job.id);
      await tx.auditLog.create({
        data: {
          organizationId: job.organizationId,
          actorUserId: job.createdById,
          action: "generation_job.succeeded",
          targetType: "GenerationJob",
          targetId: job.id,
          metadata: { workflowRunId: outputs.workflowRunId }
        }
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown generation failure";

    await prisma.$transaction(async (tx) => {
      await tx.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.FAILED,
          errorCode: "DIFY_WORKFLOW_FAILED",
          errorMessage: message,
          finishedAt: new Date()
        }
      });
      await releaseGenerationQuota(tx, job.organizationId, job.id);
      await tx.auditLog.create({
        data: {
          organizationId: job.organizationId,
          actorUserId: job.createdById,
          action: "generation_job.failed",
          targetType: "GenerationJob",
          targetId: job.id,
          metadata: { message }
        }
      });
    });

    throw error;
  }
}
