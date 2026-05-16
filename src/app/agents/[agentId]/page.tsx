import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { UploadWorkflow } from "@/components/UploadWorkflow";
import { ChatAgentClient } from "@/components/agents/ChatAgentClient";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getAgentById } from "@/lib/agents";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ agentId: string }>;
  searchParams: Promise<{ conversation?: string }>;
};

export default async function AgentRunPage({ params, searchParams }: Params) {
  const { membership, organization, user } = await getActiveMembership();
  const { agentId } = await params;
  const { conversation } = await searchParams;
  const agent = getAgentById(agentId);

  if (!agent) notFound();

  const conversations =
    agent.kind === "chatflow"
      ? await prisma.agentConversation.findMany({
          where: {
            organizationId: organization.id,
            createdById: user.id,
            agentId: agent.id
          },
          orderBy: { updatedAt: "desc" },
          take: 20
        })
      : [];

  const activeConversation = conversation
    ? await prisma.agentConversation.findFirst({
        where: {
          id: conversation,
          organizationId: organization.id,
          createdById: user.id,
          agentId: agent.id
        },
        include: {
          messages: {
            orderBy: { createdAt: "asc" }
          }
        }
      })
    : null;

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <section className="hero-band agent-hero">
          <div>
            <p className="eyebrow">{agent.category}</p>
            <h1>{agent.name}</h1>
            <p className="muted">{agent.description}</p>
          </div>
          <div className="hero-actions">
            <span className={agent.status === "online" ? "status succeeded" : "status"}>
              {agent.status === "online" ? "已上线" : "待接入"}
            </span>
            <Link className="ghost-button" href="/agents">
              <ArrowLeft size={17} />
              返回智能体中心
            </Link>
          </div>
        </section>

        {agent.status !== "online" ? (
          <section className="panel coming-soon-panel">
            <LockKeyhole size={34} />
            <h2>该智能体尚未接入</h2>
            <p className="muted">导入 Dify DSL、配置 API Key 并补充服务端适配后即可启用。</p>
          </section>
        ) : agent.kind === "workflow" ? (
          <section className="grid grid-2 dashboard-main">
            <UploadWorkflow title={`调用${agent.name}`} workflowType={agent.workflowType} />
            <div className="panel">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Agent Details</p>
                  <h2>执行说明</h2>
                </div>
                <Sparkles size={20} color={agent.accent} />
              </div>
              <div className="steps">
                <div>输入：{agent.inputLabel}</div>
                <div>输出：{agent.outputLabel}</div>
                <div>当前调用 Dify Workflow，生成任务会进入任务中心并保存结果。</div>
              </div>
            </div>
          </section>
        ) : (
          <ChatAgentClient
            activeConversationId={activeConversation?.id}
            agentId={agent.id}
            conversations={conversations.map((item) => ({
              id: item.id,
              title: item.title,
              updatedAt: item.updatedAt.toISOString()
            }))}
            examples={agent.examples}
            initialMessages={
              activeConversation?.messages.map((message) => ({
                id: message.id,
                role: message.role,
                status: message.status,
                content: message.content,
                createdAt: message.createdAt.toISOString()
              })) ?? []
            }
          />
        )}
      </main>
    </AppShell>
  );
}
