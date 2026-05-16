import { AppShell } from "@/components/AppShell";
import { TaskCenterClient } from "@/components/tasks/TaskCenterClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { getActiveMembership, isPlatformAdmin } from "@/lib/auth";
import { getRealTaskRows } from "@/lib/platformData";

export default async function TaskCenterPage() {
  const { membership, organization } = await getActiveMembership();
  const tasks = await getRealTaskRows(organization.id, 100);

  return (
    <AppShell showAdmin={isPlatformAdmin(membership.role)}>
      <main className="page">
        <PageHeader
          description="统一查看当前企业真实的图片生成任务和客服对话任务，包括排队、处理中、完成、失败和结果入口。"
          eyebrow="Task Center"
          title="任务中心"
        />
        <TaskCenterClient tasks={tasks} />
      </main>
    </AppShell>
  );
}
