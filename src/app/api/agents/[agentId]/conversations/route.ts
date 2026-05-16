import { getApiContext } from "@/lib/auth";
import { getAgentById } from "@/lib/agents";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ agentId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { agentId } = await params;
    const agent = getAgentById(agentId);
    if (!agent || agent.status !== "online") {
      return jsonError("智能体不存在或尚未上线", 404, "AGENT_NOT_FOUND");
    }

    const conversations = await prisma.agentConversation.findMany({
      where: {
        organizationId: context.organization.id,
        createdById: context.user.id,
        agentId
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    });

    return jsonOk({ conversations });
  } catch (error) {
    return handleRouteError(error);
  }
}
