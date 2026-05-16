import { NextRequest } from "next/server";
import { z } from "zod";
import { QuotaEventType } from "@prisma/client";
import { getApiContext, isPlatformAdmin } from "@/lib/auth";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

const quotaSchema = z.object({
  planName: z.string().min(1).max(80).optional(),
  monthlyImageCap: z.number().int().nonnegative().optional(),
  monthlyVideoCap: z.number().int().nonnegative().optional(),
  maxConcurrent: z.number().int().positive().max(20).optional(),
  note: z.string().max(300).optional()
});

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context || !isPlatformAdmin(context.membership.role)) {
      return jsonError("无权操作平台额度", 403, "FORBIDDEN");
    }

    const { id } = await params;
    const body = quotaSchema.parse(await request.json());
    const org = await prisma.organization.update({
      where: { id },
      data: {
        planName: body.planName,
        monthlyImageCap: body.monthlyImageCap,
        monthlyVideoCap: body.monthlyVideoCap,
        maxConcurrent: body.maxConcurrent
      }
    });

    await prisma.quotaEvent.create({
      data: {
        organizationId: id,
        type: QuotaEventType.ADJUST,
        note: body.note ?? "Admin quota adjustment"
      }
    });

    await prisma.auditLog.create({
      data: {
        organizationId: id,
        actorUserId: context.user.id,
        action: "organization.quota_updated",
        targetType: "Organization",
        targetId: id,
        metadata: body
      }
    });

    return jsonOk({ organization: org });
  } catch (error) {
    return handleRouteError(error);
  }
}
