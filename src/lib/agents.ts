import { WorkflowType } from "@prisma/client";

export type AgentStatus = "online";
export type AgentKind = "workflow" | "chatflow";

export type AgentDefinition = {
  id: string;
  name: string;
  category: string;
  description: string;
  status: AgentStatus;
  kind: AgentKind;
  workflowType?: WorkflowType;
  apiKeyEnv?: "DIFY_CLOTHING_TRY_ON_API_KEY" | "DIFY_CUSTOMER_SERVICE_API_KEY";
  accent: string;
  inputLabel: string;
  outputLabel: string;
  href: string;
  detailHref: string;
  owner: string;
  examples: string[];
};

export const agentCatalog: AgentDefinition[] = [
  {
    id: "clothing-try-on",
    name: "服装上身生成",
    category: "电商视觉",
    description: "上传服装商品图，自动生成上身展示图和短视频，适合商品视觉生产。",
    status: "online",
    kind: "workflow",
    workflowType: WorkflowType.CLOTHING_TRY_ON,
    apiKeyEnv: "DIFY_CLOTHING_TRY_ON_API_KEY",
    accent: "#2c7a64",
    inputLabel: "商品图片",
    outputLabel: "上身图 / 视频",
    href: "/agents/clothing-try-on",
    detailHref: "/agents/clothing-try-on/details",
    owner: "视觉增长组",
    examples: ["上传连衣裙商品图", "生成直播间上身视频"]
  },
  {
    id: "customer-service",
    name: "电商客服",
    category: "客户服务",
    description: "面向跨境电商知识问答、售前咨询和规则解释的对话智能体。",
    status: "online",
    kind: "chatflow",
    apiKeyEnv: "DIFY_CUSTOMER_SERVICE_API_KEY",
    accent: "#b46a3c",
    inputLabel: "客户问题",
    outputLabel: "客服回复",
    href: "/agents/customer-service",
    detailHref: "/agents/customer-service/details",
    owner: "客服运营组",
    examples: ["产品标题里有多语言算重复吗？", "平台素材位可以同时设置两套图吗？"]
  }
];

export function getAgentById(agentId: string) {
  return agentCatalog.find((agent) => agent.id === agentId);
}

export function getAgentByWorkflowType(workflowType: WorkflowType) {
  return agentCatalog.find((agent) => agent.workflowType === workflowType);
}

export function getOnlineAgents() {
  return agentCatalog.filter((agent) => agent.status === "online");
}
