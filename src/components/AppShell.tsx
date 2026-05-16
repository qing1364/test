import Link from "next/link";
import {
  BarChart3,
  Boxes,
  CheckCheck,
  Gauge,
  LayoutGrid,
  ListChecks,
  Rocket,
  Settings
} from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";

const navItems = [
  { href: "/dashboard", label: "总览 Dashboard", short: "总览", icon: Gauge },
  { href: "/agents", label: "智能体中心 Agent Hub", short: "智能体", icon: LayoutGrid },
  { href: "/tasks", label: "任务中心 Task Center", short: "任务", icon: ListChecks },
  { href: "/analytics", label: "数据分析 Analytics", short: "分析", icon: BarChart3 },
  { href: "/release", label: "审批与发布 Release Center", short: "发布", icon: Rocket },
  { href: "/admin", label: "平台管理 Admin", short: "管理", icon: Settings }
];

export function AppShell({
  children,
  showAdmin
}: {
  children: React.ReactNode;
  showAdmin: boolean;
}) {
  const visibleNav = showAdmin ? navItems : navItems.filter((item) => item.href !== "/admin");

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <Link className="brand" href="/dashboard">
            <span className="brand-mark">
              <Boxes size={18} />
            </span>
            <span>
              <strong>智作平台</strong>
              <small>Enterprise AI Agent Hub</small>
            </span>
          </Link>
          <nav className="nav">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <Link href={item.href} key={item.href}>
                  <Icon size={17} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="security-chip">
            <CheckCheck size={15} />
            API Key 已服务端托管
          </div>
          <LogoutButton />
        </div>
      </aside>

      <header className="topbar">
        <Link className="brand compact-brand" href="/dashboard">
          <span className="brand-mark">
            <Boxes size={18} />
          </span>
          <span>智作平台</span>
        </Link>
        <nav className="mobile-nav">
          {visibleNav.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <Link href={item.href} key={item.href}>
                <Icon size={17} />
                {item.short}
              </Link>
            );
          })}
          <LogoutButton />
        </nav>
      </header>
      <div className="content">{children}</div>
    </div>
  );
}
