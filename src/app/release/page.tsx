import { Check, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DataTable } from "@/components/ui/DataTable";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";

const approvals: Array<{
  id: string;
  title: string;
  type: string;
  applicant: string;
  priority: string;
  status: string;
  submittedAt: string;
}> = [];

export default async function ReleaseCenterPage() {
  const { membership } = await getActiveMembership();

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          description="审批数据后续会接入数据库表。当前不会再展示虚拟审批，避免和真实运营状态混淆。"
          eyebrow="Release Center"
          title="审批与发布"
        />

        <section className="metric-grid">
          <MetricCard label="待发布智能体" value="0" />
          <MetricCard label="待下线智能体" value="0" />
          <MetricCard label="权限申请" value="0" />
          <MetricCard label="今日已处理" value="0" />
        </section>

        <section className="panel">
          <DataTable
            columns={[
              { key: "id", header: "审批编号", render: (row) => <strong>{row.id}</strong> },
              { key: "title", header: "事项", render: (row) => row.title },
              { key: "type", header: "类型", render: (row) => row.type },
              { key: "applicant", header: "申请人", render: (row) => row.applicant },
              { key: "priority", header: "优先级", render: (row) => row.priority },
              { key: "status", header: "审批状态", render: (row) => <UniversalStatusBadge status={row.status} /> },
              { key: "submittedAt", header: "提交时间", render: (row) => row.submittedAt },
              {
                key: "actions",
                header: "审批操作",
                render: () => (
                  <div className="table-actions">
                    <button className="icon-button approve" disabled type="button" title="通过">
                      <Check size={15} />
                    </button>
                    <button className="icon-button reject" disabled type="button" title="拒绝">
                      <X size={15} />
                    </button>
                  </div>
                )
              }
            ]}
            empty="暂无真实审批记录"
            rows={approvals}
          />
        </section>
      </main>
    </AppShell>
  );
}
