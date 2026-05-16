import Link from "next/link";
import { ArrowUpRight, Image, MessageCircle, Star } from "lucide-react";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import type { AgentHubItem } from "@/lib/platformData";

const iconMap = {
  image: Image,
  message: MessageCircle
};

export function AgentCard({ agent }: { agent: AgentHubItem }) {
  const Icon = iconMap[agent.iconKey];

  return (
    <article className="agent-card agent-product-card">
      <div className="agent-card-top">
        <span className="agent-avatar" style={{ background: agent.accent }}>
          <Icon size={20} />
        </span>
        <button className={agent.favorite ? "icon-button active" : "icon-button"} type="button" title="收藏">
          <Star size={16} />
        </button>
      </div>
      <div>
        <p className="eyebrow">{agent.category}</p>
        <h2>{agent.name}</h2>
        <p className="muted">{agent.description}</p>
      </div>
      <div className="agent-card-tags">
        <UniversalStatusBadge status="已上线" />
        <span className="type-pill">{agent.type}</span>
      </div>
      <div className="agent-card-stats">
        <span>
          调用 <strong>{agent.calls}</strong>
        </span>
        <span>
          成功率 <strong>{agent.successRate}</strong>
        </span>
        <span>
          耗时 <strong>{agent.avgLatency}</strong>
        </span>
      </div>
      <div className="agent-owner-line">
        <span>{agent.owner}</span>
        <span>{agent.updatedAt}</span>
      </div>
      <div className="agent-actions">
        <Link className="primary-button" href={agent.href}>
          立即使用
        </Link>
        <Link className="ghost-button" href={agent.detailHref}>
          查看详情
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
