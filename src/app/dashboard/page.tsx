import Link from "next/link";
import { Activity, ArrowUpRight, Clock3, DollarSign, Gauge, ListChecks, Timer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BarChartMock, LineChartMock } from "@/components/ui/Charts";
import { DataTable } from "@/components/ui/DataTable";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getDashboardData } from "@/lib/platformData";

export default async function DashboardPage() {
  const { membership, organization } = await getActiveMembership();
  const dashboard = await getDashboardData(organization.id);

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          actions={
            <>
              <Link className="ghost-button" href="/tasks">
                <ListChecks size={17} />
                查看任务
              </Link>
              <Link className="primary-button" href="/agents">
                进入智能体中心
                <ArrowUpRight size={16} />
              </Link>
            </>
          }
          description="这里展示当前企业真实的 Dify 智能体调用数据，包含工作流任务和客服对话。"
          eyebrow={organization.planName}
          title={`${organization.name} AI 提效总览`}
        />

        <section className="metric-grid six">
          <MetricCard icon={Activity} label="今日调用次数" value={dashboard.metrics.todayCalls} />
          <MetricCard icon={Timer} label="本周节省工时" value={dashboard.metrics.weekSavedHours} />
          <MetricCard icon={Gauge} label="成功率" value={dashboard.metrics.successRate} />
          <MetricCard icon={Clock3} label="平均响应耗时" value={dashboard.metrics.averageResponse} />
          <MetricCard icon={DollarSign} label="本月预估成本" value={dashboard.metrics.monthCost} />
          <MetricCard icon={ListChecks} label="待处理审批" value={dashboard.metrics.pendingApprovals} />
        </section>

        <section className="grid grid-2 dashboard-main">
          <div className="panel chart-panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Usage Trend</p>
                <h2>最近 12 天调用趋势</h2>
              </div>
              <span className="type-pill">真实数据</span>
            </div>
            <LineChartMock data={dashboard.trendData} />
          </div>
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Top Agents</p>
                <h2>智能体调用排行</h2>
              </div>
            </div>
            <BarChartMock data={dashboard.popularAgents} />
          </div>
        </section>

        <section className="grid grid-2 dashboard-main">
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Recent Tasks</p>
                <h2>最近任务记录</h2>
              </div>
              <Link className="ghost-button" href="/tasks">
                全部任务
                <ArrowUpRight size={15} />
              </Link>
            </div>
            <DataTable
              columns={[
                { key: "name", header: "任务", render: (row) => <strong>{row.name}</strong> },
                { key: "agent", header: "智能体", render: (row) => row.agent },
                { key: "status", header: "状态", render: (row) => <UniversalStatusBadge status={row.status} /> },
                { key: "duration", header: "耗时", render: (row) => row.duration }
              ]}
              empty="暂无真实任务记录"
              rows={dashboard.recentTasks.slice(0, 5)}
            />
          </div>

          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Approvals</p>
                <h2>待处理审批</h2>
              </div>
              <Link className="ghost-button" href="/release">
                处理审批
                <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="empty-chat compact">
              <ListChecks size={30} />
              <h2>暂无真实审批数据</h2>
              <p className="muted">审批与发布中心后续接入数据库表后，这里会展示真实待办。</p>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
