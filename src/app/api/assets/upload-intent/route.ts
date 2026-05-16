import { NextRequest } from "next/server";
import { z } from "zod";
import { getApiContext } from "@/lib/auth";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { createUploadIntent } from "@/lib/storage";

const uploadIntentSchema = z.object({
  fileName: z.string().min(1).max(160),
  contentType: z.string().min(1),
  byteSize: z.number().int().positive()
});

export async function POST(request: NextRequest) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const body = uploadIntentSchema.parse(await request.json());
    const intent = await createUploadIntent({
      organizationId: context.organization.id,
      userId: context.user.id,
      ...body
    });

    return jsonOk({
      asset: {
        id: intent.asset.id,
        fileName: intent.asset.fileName,
        status: intent.asset.status,
        expiresAt: intent.asset.expiresAt
      },
      upload: intent.upload
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
