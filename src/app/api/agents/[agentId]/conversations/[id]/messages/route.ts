import { getApiContext } from "@/lib/auth";
import { getAgentById } from "@/lib/agents";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ agentId: string; id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { agentId, id } = await params;
    const agent = getAgentById(agentId);
    if (!agent || agent.status !== "online") {
      return jsonError("智能体不存在或尚未上线", 404, "AGENT_NOT_FOUND");
    }

    const conversation = await prisma.agentConversation.findFirst({
      where: {
        id,
        agentId,
        organizationId: context.organization.id,
        createdById: context.user.id
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    if (!conversation) return jsonError("会话不存在", 404, "CONVERSATION_NOT_FOUND");

    return jsonOk({ conversation, messages: conversation.messages });
  } catch (error) {
    return handleRouteError(error);
  }
}
