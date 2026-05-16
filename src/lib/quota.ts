import { Prisma, QuotaEventType } from "@prisma/client";

export function currentPeriod(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

export async function getQuotaSnapshot(
  tx: Prisma.TransactionClient,
  organizationId: string,
  period = currentPeriod()
) {
  return tx.quotaUsage.upsert({
    where: { organizationId_period: { organizationId, period } },
    update: {},
    create: { organizationId, period }
  });
}

export async function reserveGenerationQuota(
  tx: Prisma.TransactionClient,
  organizationId: string,
  jobId: string
) {
  const org = await tx.organization.findUniqueOrThrow({
    where: { id: organizationId }
  });
  const usage = await getQuotaSnapshot(tx, organizationId);
  const activeJobs = await tx.generationJob.count({
    where: {
      organizationId,
      status: { in: ["QUEUED", "RUNNING"] }
    }
  });

  if (usage.usedImages + usage.reservedImages + 1 > org.monthlyImageCap) {
    throw new Error("本月图片生成额度不足");
  }

  if (usage.usedVideos + usage.reservedVideos + 1 > org.monthlyVideoCap) {
    throw new Error("本月视频生成额度不足");
  }

  if (activeJobs >= org.maxConcurrent) {
    throw new Error("当前并发任务已达上限，请稍后再试");
  }

  await tx.quotaUsage.update({
    where: { organizationId_period: { organizationId, period: usage.period } },
    data: {
      reservedImages: { increment: 1 },
      reservedVideos: { increment: 1 }
    }
  });

  await tx.quotaEvent.create({
    data: {
      organizationId,
      jobId,
      type: QuotaEventType.RESERVE,
      imageDelta: 1,
      videoDelta: 1,
      note: "Generation job quota reserved"
    }
  });
}

export async function consumeGenerationQuota(
  tx: Prisma.TransactionClient,
  organizationId: string,
  jobId: string
) {
  const usage = await getQuotaSnapshot(tx, organizationId);

  await tx.quotaUsage.update({
    where: { organizationId_period: { organizationId, period: usage.period } },
    data: {
      reservedImages: { decrement: Math.min(usage.reservedImages, 1) },
      reservedVideos: { decrement: Math.min(usage.reservedVideos, 1) },
      usedImages: { increment: 1 },
      usedVideos: { increment: 1 }
    }
  });

  await tx.quotaEvent.create({
    data: {
      organizationId,
      jobId,
      type: QuotaEventType.CONSUME,
      imageDelta: 1,
      videoDelta: 1,
      note: "Generation job completed"
    }
  });
}

export async function releaseGenerationQuota(
  tx: Prisma.TransactionClient,
  organizationId: string,
  jobId: string
) {
  const usage = await getQuotaSnapshot(tx, organizationId);

  await tx.quotaUsage.update({
    where: { organizationId_period: { organizationId, period: usage.period } },
    data: {
      reservedImages: { decrement: Math.min(usage.reservedImages, 1) },
      reservedVideos: { decrement: Math.min(usage.reservedVideos, 1) }
    }
  });

  await tx.quotaEvent.create({
    data: {
      organizationId,
      jobId,
      type: QuotaEventType.RELEASE,
      imageDelta: -1,
      videoDelta: -1,
      note: "Generation job failed or was retried"
    }
  });
}
