import Link from "next/link";
import { BarChart3, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AgentHubClient } from "@/components/agents/AgentHubClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getAgentHubItems } from "@/lib/platformData";

export default async function AgentsPage() {
  const { membership, organization } = await getActiveMembership();
  const agents = await getAgentHubItems(organization.id);

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          actions={
            <>
              <Link className="ghost-button" href="/analytics">
                <BarChart3 size={17} />
                使用分析
              </Link>
              <Link className="primary-button" href="/release">
                <Plus size={17} />
                注册智能体
              </Link>
            </>
          }
          description="这里只展示已经接入并上线的 Dify 智能体。后续新增工作流或对话流后，在智能体注册表接入后自动出现在这里。"
          eyebrow="Agent Hub"
          title="智能体中心"
        />
        <AgentHubClient agents={agents} />
      </main>
    </AppShell>
  );
}
