import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DataTable } from "@/components/ui/DataTable";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getAgentDetailData } from "@/lib/platformData";

type Params = {
  params: Promise<{ agentId: string }>;
};

export default async function AgentDetailPage({ params }: Params) {
  const { membership, organization } = await getActiveMembership();
  const { agentId } = await params;
  const data = await getAgentDetailData(organization.id, agentId);

  if (!data) notFound();

  const { agent, definition, tasks, versionRecords, feedbackItems } = data;

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          actions={
            <>
              <Link className="ghost-button" href="/agents">
                <ArrowLeft size={17} />
                返回中心
              </Link>
              <Link className="primary-button" href={agent.href}>
                <Play size={17} />
                立即使用
              </Link>
            </>
          }
          description={agent.description}
          eyebrow={agent.category}
          title={agent.name}
        />

        <section className="metric-grid">
          <MetricCard label="调用次数" value={agent.calls} />
          <MetricCard label="成功率" value={agent.successRate} />
          <MetricCard label="平均耗时" value={agent.avgLatency} />
          <MetricCard label="负责人" value={agent.owner} />
        </section>

        <section className="grid grid-2 dashboard-main">
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Basic</p>
                <h2>基本信息</h2>
              </div>
              <UniversalStatusBadge status="已上线" />
            </div>
            <div className="detail-grid">
              <span>类型</span>
              <strong>{agent.type}</strong>
              <span>分类</span>
              <strong>{agent.category}</strong>
              <span>负责人</span>
              <strong>{agent.owner}</strong>
              <span>最近更新时间</span>
              <strong>{agent.updatedAt}</strong>
              <span>权限范围</span>
              <strong>当前企业空间成员可用</strong>
            </div>
          </div>

          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Guide</p>
                <h2>使用说明</h2>
              </div>
            </div>
            <div className="steps">
              <div>输入参数：{definition?.inputLabel ?? "业务输入"}</div>
              <div>输出示例：{definition?.outputLabel ?? "智能体结果"}</div>
              <div>调用记录、客服对话和生成任务都会保留在当前企业空间内，不会跨企业串用。</div>
            </div>
          </div>
        </section>

        <section className="grid grid-2 dashboard-main">
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Versions</p>
                <h2>版本记录</h2>
              </div>
            </div>
            <DataTable
              columns={[
                { key: "version", header: "版本", render: (row) => <strong>{row.version}</strong> },
                { key: "date", header: "日期", render: (row) => row.date },
                { key: "owner", header: "负责人", render: (row) => row.owner },
                { key: "note", header: "说明", render: (row) => row.note }
              ]}
              rows={versionRecords}
            />
          </div>

          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Feedback</p>
                <h2>用户反馈</h2>
              </div>
            </div>
            {feedbackItems.length ? (
              <div className="approval-list">
                {feedbackItems.map((item) => (
                  <div className="approval-item" key={item.user}>
                    <div>
                      <strong>
                        {item.user} · {item.score}/5
                      </strong>
                      <p className="muted">{item.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">暂无真实用户反馈。</p>
            )}
          </div>
        </section>

        <section className="panel dashboard-main">
          <div className="section-title">
            <div>
              <p className="eyebrow">Runs</p>
              <h2>调用记录</h2>
            </div>
          </div>
          <DataTable
            columns={[
              { key: "id", header: "任务编号", render: (row) => <strong>{row.id.slice(-10)}</strong> },
              { key: "name", header: "任务名称", render: (row) => row.name },
              { key: "submitter", header: "提交人", render: (row) => row.submitter },
              { key: "status", header: "状态", render: (row) => <UniversalStatusBadge status={row.status} /> },
              { key: "duration", header: "耗时", render: (row) => row.duration }
            ]}
            empty="暂无真实调用记录"
            rows={tasks}
          />
        </section>
      </main>
    </AppShell>
  );
}
