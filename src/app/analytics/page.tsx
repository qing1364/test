import { BarChart3, Coins, FileText, Image, MessageCircle, Timer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BarChartMock, DonutLegend, LineChartMock } from "@/components/ui/Charts";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getAnalyticsData } from "@/lib/platformData";

export default async function AnalyticsPage() {
  const { membership, organization } = await getActiveMembership();
  const analytics = await getAnalyticsData(organization.id);

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          description="基于当前企业数据库中的生成任务、客服对话、消息记录和文件资产计算。"
          eyebrow="Analytics"
          title="数据分析"
        />

        <section className="metric-grid">
          <MetricCard icon={BarChart3} label="今日调用" value={analytics.metrics.todayCalls} />
          <MetricCard icon={Timer} label="平均耗时" value={analytics.metrics.averageResponse} />
          <MetricCard icon={Coins} label="本月预估成本" value={analytics.metrics.monthCost} />
          <MetricCard icon={MessageCircle} label="成功率" value={analytics.metrics.successRate} />
        </section>

        <section className="grid grid-2 dashboard-main">
          <div className="panel chart-panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Calls</p>
                <h2>调用趋势折线图</h2>
              </div>
            </div>
            <LineChartMock data={analytics.trendData} />
          </div>
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Ranking</p>
                <h2>智能体使用排行</h2>
              </div>
            </div>
            <BarChartMock data={analytics.popularAgents} />
          </div>
        </section>

        <section className="grid grid-3 dashboard-main">
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Team</p>
                <h2>团队使用占比</h2>
              </div>
            </div>
            <DonutLegend data={analytics.departmentUsage} />
          </div>
          <div className="panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Failure</p>
                <h2>失败原因分布</h2>
              </div>
            </div>
            <BarChartMock data={analytics.failureReasons.length ? analytics.failureReasons : [{ name: "暂无失败", value: 0 }]} />
          </div>
          <div className="panel chart-panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">Cost</p>
                <h2>成本趋势</h2>
              </div>
            </div>
            <LineChartMock data={analytics.costTrendData} />
          </div>
        </section>

        <section className="metric-grid dashboard-main">
          <MetricCard icon={MessageCircle} label="Token 消耗" value={analytics.consumptionStats.tokenTotal} />
          <MetricCard icon={Image} label="图片资产" value={`${analytics.consumptionStats.imageAssets} 个`} />
          <MetricCard icon={FileText} label="视频资产" value={`${analytics.consumptionStats.videoAssets} 个`} />
          <MetricCard icon={Coins} label="文件占用" value={`${analytics.consumptionStats.fileSizeMb.toFixed(2)} MB`} />
        </section>
      </main>
    </AppShell>
  );
}
