import { AgentMessageRole, AgentMessageStatus, JobStatus } from "@prisma/client";
import { agentCatalog, getAgentByWorkflowType } from "@/lib/agents";
import { prisma } from "@/lib/prisma";

export type AgentHubStatus = "online";
export type AgentHubType = "Workflow" | "Chatflow";
export type AgentIconKey = "image" | "message";

export type AgentHubItem = {
  id: string;
  name: string;
  category: string;
  status: AgentHubStatus;
  type: AgentHubType;
  description: string;
  calls: number;
  successRate: string;
  avgLatency: string;
  owner: string;
  updatedAt: string;
  href: string;
  detailHref: string;
  iconKey: AgentIconKey;
  accent: string;
  favorite: boolean;
};

export type TaskCenterRow = {
  id: string;
  name: string;
  agent: string;
  agentId: string;
  submitter: string;
  submittedAt: string;
  status: string;
  duration: string;
  result: string;
  detailHref?: string;
  downloadHref?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WORKFLOW_IMAGE_UNIT_COST = 0.6;
const CHAT_MESSAGE_UNIT_COST = 0.02;

function startOfDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfWeek(date = new Date()) {
  const day = date.getDay() || 7;
  const result = startOfDay(date);
  result.setDate(result.getDate() - day + 1);
  return result;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  })
    .format(date)
    .replaceAll("/", "-");
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function formatDuration(start?: Date | null, end?: Date | null) {
  if (!start || !end) return "-";
  const seconds = Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${seconds % 60}s`;
}

function secondsBetween(start?: Date | null, end?: Date | null) {
  if (!start || !end) return null;
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 1000));
}

function average(values: number[]) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatSeconds(value: number | null) {
  if (!value) return "-";
  return value >= 60 ? `${Math.round(value)}s` : `${value.toFixed(1)}s`;
}

function formatSuccessRate(success: number, total: number) {
  if (total === 0) return "-";
  return `${((success / total) * 100).toFixed(1)}%`;
}

function jobStatusLabel(status: JobStatus) {
  const labels: Record<JobStatus, string> = {
    QUEUED: "排队中",
    RUNNING: "处理中",
    SUCCEEDED: "已完成",
    FAILED: "失败",
    EXPIRED: "已过期"
  };
  return labels[status];
}

function jobResultText(job: {
  status: JobStatus;
  generatedImage: string | null;
  videoUrl: string | null;
  errorMessage: string | null;
}) {
  if (job.status === "SUCCEEDED") {
    if (job.videoUrl) return "视频已生成";
    if (job.generatedImage) return "图片已生成";
    return "已完成";
  }
  if (job.status === "FAILED") return job.errorMessage ?? "调用失败";
  if (job.status === "EXPIRED") return "结果已过期";
  return "等待结果";
}

function shortText(value: string, max = 28) {
  return value.length > max ? `${value.slice(0, max)}...` : value;
}

function chatLatencyFromMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== "object") return null;
  const usage = "usage" in metadata ? (metadata as { usage?: unknown }).usage : metadata;
  if (!usage || typeof usage !== "object") return null;
  const latency = (usage as { latency?: unknown; total_latency?: unknown }).latency ?? (usage as { total_latency?: unknown }).total_latency;
  return typeof latency === "number" ? latency : null;
}

function buildDaySeries(items: Date[], days = 12) {
  const today = startOfDay();
  return Array.from({ length: days }, (_, index) => {
    const day = new Date(today.getTime() - (days - index - 1) * DAY_MS);
    const next = new Date(day.getTime() + DAY_MS);
    return items.filter((item) => item >= day && item < next).length;
  });
}

export async function getRealTaskRows(organizationId: string, take = 80): Promise<TaskCenterRow[]> {
  const [jobs, userMessages] = await Promise.all([
    prisma.generationJob.findMany({
      where: { organizationId },
      include: {
        createdBy: true
      },
      orderBy: { createdAt: "desc" },
      take
    }),
    prisma.agentMessage.findMany({
      where: {
        organizationId,
        role: AgentMessageRole.USER
      },
      include: {
        createdBy: true,
        conversation: {
          include: {
            messages: {
              where: { role: AgentMessageRole.ASSISTANT },
              orderBy: { createdAt: "desc" },
              take: 1
            }
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take
    })
  ]);

  const workflowRows: TaskCenterRow[] = jobs.map((job) => {
    const agent = getAgentByWorkflowType(job.workflowType);
    return {
      id: job.id,
      name: job.sourceAssetId ? `服装上身任务 ${job.id.slice(-6)}` : `生成任务 ${job.id.slice(-6)}`,
      agent: agent?.name ?? "服装上身生成",
      agentId: agent?.id ?? "clothing-try-on",
      submitter: job.createdBy.name,
      submittedAt: formatDateTime(job.createdAt),
      status: jobStatusLabel(job.status),
      duration: formatDuration(job.startedAt, job.finishedAt),
      result: jobResultText(job),
      detailHref: `/jobs/${job.id}`,
      downloadHref: job.videoUrl ?? job.generatedImage ?? undefined
    };
  });

  const chatRows: TaskCenterRow[] = userMessages.map((message) => {
    const agent = agentCatalog.find((item) => item.id === message.agentId);
    const assistant = message.conversation.messages[0];
    return {
      id: message.id,
      name: shortText(message.content),
      agent: agent?.name ?? "电商客服",
      agentId: message.agentId,
      submitter: message.createdBy.name,
      submittedAt: formatDateTime(message.createdAt),
      status: assistant?.status === AgentMessageStatus.FAILED ? "失败" : assistant ? "已完成" : "处理中",
      duration: formatSeconds(chatLatencyFromMetadata(assistant?.metadata)),
      result: assistant?.status === AgentMessageStatus.FAILED ? assistant.errorMessage ?? "回复失败" : shortText(assistant?.content ?? "等待回复", 36),
      detailHref: `/agents/${message.agentId}`
    };
  });

  return [...workflowRows, ...chatRows]
    .sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1))
    .slice(0, take);
}

export async function getAgentHubItems(organizationId: string): Promise<AgentHubItem[]> {
  const [jobs, assistantMessages, userMessageCounts] = await Promise.all([
    prisma.generationJob.findMany({
      where: { organizationId },
      select: {
        workflowType: true,
        status: true,
        startedAt: true,
        finishedAt: true,
        updatedAt: true
      }
    }),
    prisma.agentMessage.findMany({
      where: {
        organizationId,
        role: AgentMessageRole.ASSISTANT
      },
      select: {
        agentId: true,
        status: true,
        metadata: true,
        createdAt: true
      }
    }),
    prisma.agentMessage.groupBy({
      by: ["agentId"],
      where: {
        organizationId,
        role: AgentMessageRole.USER
      },
      _count: true
    })
  ]);

  const userCounts = new Map(userMessageCounts.map((item) => [item.agentId, item._count]));

  return agentCatalog.map((agent) => {
    if (agent.kind === "workflow" && agent.workflowType) {
      const agentJobs = jobs.filter((job) => job.workflowType === agent.workflowType);
      const durations = agentJobs
        .map((job) => secondsBetween(job.startedAt, job.finishedAt))
        .filter((value): value is number => value !== null);
      return {
        id: agent.id,
        name: agent.name,
        category: agent.category,
        status: agent.status,
        type: "Workflow",
        description: agent.description,
        calls: agentJobs.length,
        successRate: formatSuccessRate(agentJobs.filter((job) => job.status === "SUCCEEDED").length, agentJobs.length),
        avgLatency: formatSeconds(average(durations)),
        owner: agent.owner,
        updatedAt: agentJobs[0]?.updatedAt ? formatDate(agentJobs[0].updatedAt) : "尚无调用",
        href: agent.href,
        detailHref: agent.detailHref,
        iconKey: "image",
        accent: agent.accent,
        favorite: true
      } satisfies AgentHubItem;
    }

    const messages = assistantMessages.filter((message) => message.agentId === agent.id);
    const latencies = messages
      .map((message) => chatLatencyFromMetadata(message.metadata))
      .filter((value): value is number => value !== null);
    const totalCalls = userCounts.get(agent.id) ?? messages.length;
    return {
      id: agent.id,
      name: agent.name,
      category: agent.category,
      status: agent.status,
      type: "Chatflow",
      description: agent.description,
      calls: totalCalls,
      successRate: formatSuccessRate(messages.filter((message) => message.status === "SENT").length, totalCalls),
      avgLatency: formatSeconds(average(latencies)),
      owner: agent.owner,
      updatedAt: messages[0]?.createdAt ? formatDate(messages[0].createdAt) : "尚无调用",
      href: agent.href,
      detailHref: agent.detailHref,
      iconKey: "message",
      accent: agent.accent,
      favorite: true
    } satisfies AgentHubItem;
  });
}

export async function getDashboardData(organizationId: string) {
  const today = startOfDay();
  const week = startOfWeek();
  const month = startOfMonth();

  const [jobs, userMessages, assistantMessages, tasks] = await Promise.all([
    prisma.generationJob.findMany({
      where: { organizationId },
      select: {
        status: true,
        startedAt: true,
        finishedAt: true,
        createdAt: true,
        updatedAt: true,
        workflowType: true
      }
    }),
    prisma.agentMessage.findMany({
      where: {
        organizationId,
        role: AgentMessageRole.USER
      },
      select: {
        agentId: true,
        createdAt: true
      }
    }),
    prisma.agentMessage.findMany({
      where: {
        organizationId,
        role: AgentMessageRole.ASSISTANT
      },
      select: {
        agentId: true,
        status: true,
        metadata: true,
        createdAt: true
      }
    }),
    getRealTaskRows(organizationId, 8)
  ]);

  const allCallDates = [...jobs.map((job) => job.createdAt), ...userMessages.map((message) => message.createdAt)];
  const todayCalls = allCallDates.filter((date) => date >= today).length;
  const weekCalls = allCallDates.filter((date) => date >= week).length;
  const monthJobs = jobs.filter((job) => job.createdAt >= month);
  const monthChats = userMessages.filter((message) => message.createdAt >= month);
  const totalCalls = jobs.length + userMessages.length;
  const successfulCalls = jobs.filter((job) => job.status === "SUCCEEDED").length + assistantMessages.filter((message) => message.status === "SENT").length;
  const finishedWorkflowDurations = jobs
    .map((job) => secondsBetween(job.startedAt, job.finishedAt))
    .filter((value): value is number => value !== null);
  const chatLatencies = assistantMessages
    .map((message) => chatLatencyFromMetadata(message.metadata))
    .filter((value): value is number => value !== null);
  const averageResponse = average([...finishedWorkflowDurations, ...chatLatencies]);
  const estimatedSavedHours = ((jobs.filter((job) => job.createdAt >= week).length * 8 + userMessages.filter((message) => message.createdAt >= week).length * 3) / 60).toFixed(1);
  const estimatedCost = monthJobs.length * WORKFLOW_IMAGE_UNIT_COST + monthChats.length * CHAT_MESSAGE_UNIT_COST;
  const agentItems = await getAgentHubItems(organizationId);

  return {
    metrics: {
      todayCalls,
      weekSavedHours: `${estimatedSavedHours}h`,
      successRate: formatSuccessRate(successfulCalls, totalCalls),
      averageResponse: formatSeconds(averageResponse),
      monthCost: `¥${estimatedCost.toFixed(2)}`,
      pendingApprovals: 0
    },
    trendData: buildDaySeries(allCallDates),
    popularAgents: agentItems
      .map((agent) => ({ name: agent.name, value: agent.calls }))
      .sort((a, b) => b.value - a.value),
    recentTasks: tasks
  };
}

export async function getAnalyticsData(organizationId: string) {
  const dashboard = await getDashboardData(organizationId);
  const [jobs, assistantMessages, assets] = await Promise.all([
    prisma.generationJob.findMany({
      where: { organizationId },
      select: {
        status: true,
        errorCode: true,
        errorMessage: true,
        createdAt: true
      }
    }),
    prisma.agentMessage.findMany({
      where: {
        organizationId,
        role: AgentMessageRole.ASSISTANT
      },
      select: {
        status: true,
        metadata: true,
        createdAt: true
      }
    }),
    prisma.asset.findMany({
      where: { organizationId },
      select: {
        kind: true,
        byteSize: true
      }
    })
  ]);

  const failureMap = new Map<string, number>();
  for (const job of jobs.filter((item) => item.status === "FAILED")) {
    const reason = job.errorCode || shortText(job.errorMessage ?? "工作流失败", 12);
    failureMap.set(reason, (failureMap.get(reason) ?? 0) + 1);
  }
  for (const message of assistantMessages.filter((item) => item.status === "FAILED")) {
    failureMap.set("客服回复失败", (failureMap.get("客服回复失败") ?? 0) + 1);
  }

  const month = startOfMonth();
  const monthCallDates = [
    ...jobs.filter((job) => job.createdAt >= month).map((job) => job.createdAt),
    ...assistantMessages.filter((message) => message.createdAt >= month).map((message) => message.createdAt)
  ];
  const costTrend = buildDaySeries(monthCallDates).map((value) => Number((value * 0.28).toFixed(2)));
  const tokenTotal = assistantMessages.reduce((sum, message) => {
    const metadata = message.metadata;
    if (!metadata || typeof metadata !== "object") return sum;
    const usage = "usage" in metadata ? (metadata as { usage?: unknown }).usage : metadata;
    if (!usage || typeof usage !== "object") return sum;
    const totalTokens = (usage as { total_tokens?: unknown }).total_tokens;
    return sum + (typeof totalTokens === "number" ? totalTokens : 0);
  }, 0);

  return {
    ...dashboard,
    departmentUsage: [
      { name: "视觉增长组", value: jobs.length },
      { name: "客服运营组", value: assistantMessages.length }
    ],
    failureReasons: Array.from(failureMap.entries()).map(([name, value]) => ({ name, value })),
    costTrendData: costTrend,
    consumptionStats: {
      tokenTotal,
      imageAssets: assets.filter((asset) => asset.kind !== "GENERATED_VIDEO").length,
      videoAssets: assets.filter((asset) => asset.kind === "GENERATED_VIDEO").length,
      fileSizeMb: assets.reduce((sum, asset) => sum + asset.byteSize, 0) / 1024 / 1024
    }
  };
}

export async function getAgentDetailData(organizationId: string, agentId: string) {
  const agent = (await getAgentHubItems(organizationId)).find((item) => item.id === agentId);
  if (!agent) return null;
  const tasks = (await getRealTaskRows(organizationId, 50)).filter((task) => task.agentId === agentId);
  const definition = agentCatalog.find((item) => item.id === agentId);
  return {
    agent,
    definition,
    tasks,
    versionRecords: [
      {
        version: agentId === "customer-service" ? "chatflow@current" : "clothing-try-on@2026-05-15",
        date: agent.updatedAt === "尚无调用" ? "未产生调用" : agent.updatedAt,
        owner: agent.owner,
        note: "当前生产环境接入版本"
      }
    ],
    feedbackItems: [] as Array<{ user: string; score: number; content: string }>
  };
}
