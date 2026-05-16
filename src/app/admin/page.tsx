import { Building2, KeyRound, ScrollText, Shield, Users, Workflow } from "lucide-react";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AdminQuotaForm } from "@/components/AdminQuotaForm";
import { DataTable } from "@/components/ui/DataTable";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { agentCatalog } from "@/lib/agents";
import { currentPeriod, getQuotaSnapshot } from "@/lib/quota";
import { prisma } from "@/lib/prisma";

const managementModules = [
  { name: "用户管理", desc: "成员账号、启停用、登录策略", icon: Users, status: "已上线" },
  { name: "角色管理", desc: "平台管理员、组织管理员、普通成员", icon: Shield, status: "已上线" },
  { name: "部门管理", desc: "按业务部门统计与授权", icon: Building2, status: "待接入" },
  { name: "智能体注册", desc: "DSL 版本、类型、负责人、入口配置", icon: Workflow, status: "已上线" },
  { name: "API Key 配置", desc: "服务端密钥托管与轮换", icon: KeyRound, status: "已上线" },
  { name: "系统日志", desc: "调用日志、错误日志、运行事件", icon: ScrollText, status: "已上线" }
];

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

export default async function AdminPage() {
  const { membership } = await getActiveMembership();
  if (!isPlatformAdmin(membership.role)) notFound();

  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      members: true,
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { actor: true }
      }
    }
  });

  const selected = organizations[0];
  const usage = selected ? await getQuotaSnapshot(prisma, selected.id, currentPeriod()) : null;

  return (
    <AppShell showAdmin>
      <main className="page">
        <PageHeader
          description="管理企业组织、权限、额度、智能体注册、API Key、系统日志和操作审计。"
          eyebrow="Admin"
          title="平台管理"
        />

        {selected && usage ? (
          <>
            <section className="metric-grid">
              <MetricCard label="组织数量" value={organizations.length} />
              <MetricCard label="当前成员" value={selected.members.length} />
              <MetricCard label="已上线智能体" value={agentCatalog.length} />
              <MetricCard label="图片额度已用" value={`${usage.usedImages}/${selected.monthlyImageCap}`} />
            </section>

            <section className="grid grid-2 dashboard-main">
              <div className="panel">
                <div className="section-title">
                  <div>
                    <p className="eyebrow">Quota</p>
                    <h2>{selected.name}</h2>
                  </div>
                </div>
                <AdminQuotaForm
                  organization={{
                    id: selected.id,
                    planName: selected.planName,
                    monthlyImageCap: selected.monthlyImageCap,
                    monthlyVideoCap: selected.monthlyVideoCap,
                    maxConcurrent: selected.maxConcurrent
                  }}
                />
              </div>

              <div className="panel">
                <div className="section-title">
                  <div>
                    <p className="eyebrow">Modules</p>
                    <h2>基础管理模块</h2>
                  </div>
                </div>
                <div className="admin-module-grid">
                  {managementModules.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div className="admin-module" key={item.name}>
                        <span className="metric-icon">
                          <Icon size={17} />
                        </span>
                        <div>
                          <strong>{item.name}</strong>
                          <p className="muted">{item.desc}</p>
                        </div>
                        <UniversalStatusBadge status={item.status} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="panel dashboard-main">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Audit</p>
                  <h2>操作审计</h2>
                </div>
              </div>
              <DataTable
                columns={[
                  { key: "time", header: "时间", render: (row) => formatDateTime(row.createdAt) },
                  { key: "actor", header: "操作人", render: (row) => row.actor?.name ?? "系统" },
                  { key: "action", header: "动作", render: (row) => row.action },
                  { key: "target", header: "对象", render: (row) => row.targetId ?? row.targetType },
                  { key: "status", header: "状态", render: () => <UniversalStatusBadge status="已完成" /> }
                ]}
                empty="暂无真实审计记录"
                rows={selected.auditLogs}
              />
            </section>
          </>
        ) : (
          <section className="panel">
            <p className="muted">暂无客户组织。</p>
          </section>
        )}
      </main>
    </AppShell>
  );
}
