"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AgentCard } from "@/components/agents/AgentCard";
import type { AgentHubItem, AgentHubType } from "@/lib/platformData";

const statuses = ["全部", "已上线"] as const;
const types: Array<"全部" | AgentHubType> = ["全部", "Workflow", "Chatflow"];

export function AgentHubClient({ agents }: { agents: AgentHubItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const [status, setStatus] = useState<(typeof statuses)[number]>("全部");
  const [type, setType] = useState<(typeof types)[number]>("全部");

  const categories = useMemo(() => ["全部", ...Array.from(new Set(agents.map((agent) => agent.category)))], [agents]);

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const matchQuery = agent.name.toLowerCase().includes(query.trim().toLowerCase());
      const matchCategory = category === "全部" || agent.category === category;
      const matchStatus = status === "全部" || agent.status === "online";
      const matchType = type === "全部" || agent.type === type;
      return matchQuery && matchCategory && matchStatus && matchType;
    });
  }, [agents, category, query, status, type]);

  return (
    <>
      <section className="filter-panel">
        <label className="search-box">
          <Search size={17} />
          <input placeholder="搜索智能体名称" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
          {statuses.map((item) => (
            <option key={item}>{item === "全部" ? "全部状态" : item}</option>
          ))}
        </select>
        <select value={type} onChange={(event) => setType(event.target.value as typeof type)}>
          {types.map((item) => (
            <option key={item}>{item === "全部" ? "全部类型" : item}</option>
          ))}
        </select>
      </section>

      <section className="agent-grid wide">
        {filteredAgents.map((agent) => (
          <AgentCard agent={agent} key={agent.id} />
        ))}
        {filteredAgents.length === 0 ? (
          <div className="panel">
            <p className="muted">没有找到符合条件的已上线智能体。</p>
          </div>
        ) : null}
      </section>
    </>
  );
}
