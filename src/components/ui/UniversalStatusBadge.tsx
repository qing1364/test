const statusClass: Record<string, string> = {
  已上线: "succeeded",
  可用: "succeeded",
  已完成: "succeeded",
  通过: "succeeded",
  成功: "succeeded",
  测试中: "testing",
  审批中: "testing",
  处理中: "testing",
  运行中: "testing",
  排队中: "queued",
  待审批: "queued",
  待接入: "queued",
  已下线: "offline",
  已过期: "offline",
  失败: "failed",
  拒绝: "failed"
};

export function UniversalStatusBadge({ status }: { status: string }) {
  return <span className={`status ${statusClass[status] ?? ""}`}>{status}</span>;
}
