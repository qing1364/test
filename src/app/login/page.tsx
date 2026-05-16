import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <main className="login-page">
      <section className="panel login-panel">
        <p className="eyebrow">Dify Workflow Delivery</p>
        <h1>企业智能体后台</h1>
        <p className="muted">用自己的业务系统承接客户、额度、任务、文件和日志，Dify 负责 AI 工作流执行。</p>
        <LoginForm />
      </section>
    </main>
  );
}
