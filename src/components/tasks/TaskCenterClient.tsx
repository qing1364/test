"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, RotateCw, Search } from "lucide-react";
import { DataTable } from "@/components/ui/DataTable";
import { UniversalStatusBadge } from "@/components/ui/UniversalStatusBadge";
import type { TaskCenterRow } from "@/lib/platformData";

const statuses = ["全部", "排队中", "处理中", "已完成", "失败", "已过期"];

export function TaskCenterClient({ tasks }: { tasks: TaskCenterRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部");
  const [agent, setAgent] = useState("全部");
  const [selectedTask, setSelectedTask] = useState<TaskCenterRow | null>(null);

  const agents = useMemo(() => ["全部", ...Array.from(new Set(tasks.map((task) => task.agent)))], [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const normalizedQuery = query.toLowerCase();
      const matchQuery =
        task.name.toLowerCase().includes(normalizedQuery) ||
        task.id.toLowerCase().includes(normalizedQuery) ||
        task.submitter.toLowerCase().includes(normalizedQuery);
      const matchStatus = status === "全部" || task.status === status;
      const matchAgent = agent === "全部" || task.agent === agent;
      return matchQuery && matchStatus && matchAgent;
    });
  }, [agent, query, status, tasks]);

  return (
    <>
      <section className="filter-panel">
        <label className="search-box">
          <Search size={17} />
          <input placeholder="搜索任务编号、任务名称或提交人" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          {statuses.map((item) => (
            <option key={item}>{item === "全部" ? "全部状态" : item}</option>
          ))}
        </select>
        <select value={agent} onChange={(event) => setAgent(event.target.value)}>
          {agents.map((item) => (
            <option key={item}>{item === "全部" ? "全部智能体" : item}</option>
          ))}
        </select>
      </section>

      <section className="panel">
        <DataTable
          columns={[
            { key: "id", header: "任务编号", render: (row) => <strong>{row.id.slice(-10)}</strong> },
            { key: "name", header: "任务名称", render: (row) => row.name },
            { key: "agent", header: "所属智能体", render: (row) => row.agent },
            { key: "submitter", header: "提交人", render: (row) => row.submitter },
            { key: "submittedAt", header: "提交时间", render: (row) => row.submittedAt },
            { key: "status", header: "状态", render: (row) => <UniversalStatusBadge status={row.status} /> },
            { key: "duration", header: "耗时", render: (row) => row.duration },
            { key: "result", header: "结果", render: (row) => row.result },
            {
              key: "actions",
              header: "操作",
              render: (row) => (
                <div className="table-actions">
                  <button className="icon-button" onClick={() => setSelectedTask(row)} type="button" title="查看">
                    <Eye size={15} />
                  </button>
                  {row.downloadHref ? (
                    <Link className="icon-button" href={row.downloadHref} title="下载">
                      <Download size={15} />
                    </Link>
                  ) : (
                    <button className="icon-button" disabled type="button" title="暂无可下载结果">
                      <Download size={15} />
                    </button>
                  )}
                  <button className="icon-button" disabled={row.status !== "失败"} type="button" title="重试请进入任务详情">
                    <RotateCw size={15} />
                  </button>
                </div>
              )
            }
          ]}
          empty="暂无真实任务记录"
          rows={filteredTasks}
        />
      </section>

      {selectedTask ? (
        <div className="modal-backdrop" onClick={() => setSelectedTask(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="section-title">
              <div>
                <p className="eyebrow">Task Detail</p>
                <h2>{selectedTask.name}</h2>
              </div>
              <UniversalStatusBadge status={selectedTask.status} />
            </div>
            <div className="detail-grid">
              <span>任务编号</span>
              <strong>{selectedTask.id}</strong>
              <span>所属智能体</span>
              <strong>{selectedTask.agent}</strong>
              <span>提交人</span>
              <strong>{selectedTask.submitter}</strong>
              <span>提交时间</span>
              <strong>{selectedTask.submittedAt}</strong>
              <span>耗时</span>
              <strong>{selectedTask.duration}</strong>
              <span>结果</span>
              <strong>{selectedTask.result}</strong>
            </div>
            <div className="hero-actions" style={{ marginTop: 18 }}>
              <button className="ghost-button" onClick={() => setSelectedTask(null)} type="button">
                关闭
              </button>
              {selectedTask.detailHref ? (
                <Link className="primary-button" href={selectedTask.detailHref}>
                  查看详情
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
