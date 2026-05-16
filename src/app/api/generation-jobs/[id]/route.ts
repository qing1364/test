import { getApiContext } from "@/lib/auth";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { id } = await params;
    const job = await prisma.generationJob.findFirst({
      where: { id, organizationId: context.organization.id },
      include: {
        sourceAsset: true,
        resultAssets: true
      }
    });

    if (!job) return jsonError("任务不存在", 404, "NOT_FOUND");
    return jsonOk({ job });
  } catch (error) {
    return handleRouteError(error);
  }
}
