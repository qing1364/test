import { NextRequest } from "next/server";
import { AgentMessageRole, AgentMessageStatus } from "@prisma/client";
import { z } from "zod";
import { getApiContext } from "@/lib/auth";
import { getAgentById } from "@/lib/agents";
import { sendCustomerServiceMessage } from "@/lib/dify";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ agentId: string }>;
};

const chatSchema = z.object({
  query: z.string().trim().min(1, "请输入问题").max(4000, "问题过长"),
  conversationId: z.string().optional().nullable()
});

function titleFromQuery(query: string) {
  return query.length > 28 ? `${query.slice(0, 28)}...` : query;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { agentId } = await params;
    const agent = getAgentById(agentId);
    if (!agent || agent.status !== "online" || agent.kind !== "chatflow") {
      return jsonError("智能体不存在或不支持对话", 404, "AGENT_NOT_CHATFLOW");
    }

    const body = chatSchema.parse(await request.json());

    const conversation = body.conversationId
      ? await prisma.agentConversation.findFirst({
          where: {
            id: body.conversationId,
            agentId,
            organizationId: context.organization.id,
            createdById: context.user.id
          }
        })
      : await prisma.agentConversation.create({
          data: {
            organizationId: context.organization.id,
            createdById: context.user.id,
            agentId,
            title: titleFromQuery(body.query)
          }
        });

    if (!conversation) {
      return jsonError("会话不存在或无权访问", 404, "CONVERSATION_NOT_FOUND");
    }

    const userMessage = await prisma.agentMessage.create({
      data: {
        organizationId: context.organization.id,
        conversationId: conversation.id,
        createdById: context.user.id,
        agentId,
        role: AgentMessageRole.USER,
        content: body.query
      }
    });

    try {
      const response = await sendCustomerServiceMessage({
        query: body.query,
        user: `${context.organization.slug}:${context.user.email}`,
        conversationId: conversation.difyConversationId
      });

      const assistantMessage = await prisma.$transaction(async (tx) => {
        await tx.agentConversation.update({
          where: { id: conversation.id },
          data: {
            difyConversationId: response.conversation_id ?? conversation.difyConversationId,
            updatedAt: new Date()
          }
        });

        return tx.agentMessage.create({
          data: {
            organizationId: context.organization.id,
            conversationId: conversation.id,
            createdById: context.user.id,
            agentId,
            role: AgentMessageRole.ASSISTANT,
            status: AgentMessageStatus.SENT,
            content: response.answer ?? "",
            difyMessageId: response.message_id ?? response.id,
            difyTaskId: response.task_id,
            difyConversationId: response.conversation_id,
            metadata: response.metadata ? JSON.parse(JSON.stringify(response.metadata)) : undefined
          }
        });
      });

      return jsonOk({ conversationId: conversation.id, userMessage, assistantMessage });
    } catch (error) {
      const message =
        error instanceof Error && error.name === "AbortError"
          ? "Dify 客服智能体响应超时，请检查 Dify 对话流或模型节点状态"
          : error instanceof Error
            ? error.message
            : "客服智能体调用失败";
      await prisma.agentMessage.create({
        data: {
          organizationId: context.organization.id,
          conversationId: conversation.id,
          createdById: context.user.id,
          agentId,
          role: AgentMessageRole.ASSISTANT,
          status: AgentMessageStatus.FAILED,
          content: "智能体暂时无法回复，请稍后重试。",
          errorMessage: message
        }
      });
      throw error;
    }
  } catch (error) {
    return handleRouteError(error);
  }
}
