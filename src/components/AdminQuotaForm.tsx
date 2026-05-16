"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

type OrgInput = {
  id: string;
  planName: string;
  monthlyImageCap: number;
  monthlyVideoCap: number;
  maxConcurrent: number;
};

export function AdminQuotaForm({ organization }: { organization: OrgInput }) {
  const router = useRouter();
  const [form, setForm] = useState(organization);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");

    const response = await fetch(`/api/admin/organizations/${organization.id}/quota`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planName: form.planName,
        monthlyImageCap: Number(form.monthlyImageCap),
        monthlyVideoCap: Number(form.monthlyVideoCap),
        maxConcurrent: Number(form.maxConcurrent),
        note: "Updated from admin console"
      })
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      setMessage(payload?.error?.message ?? "保存失败");
      return;
    }

    setMessage("额度已保存");
    router.refresh();
  }

  return (
    <form className="form" onSubmit={submit}>
      {message ? <div className={message.includes("失败") ? "alert" : "alert success"}>{message}</div> : null}
      <label className="field">
        <span>套餐名称</span>
        <input
          value={form.planName}
          onChange={(event) => setForm({ ...form, planName: event.target.value })}
        />
      </label>
      <label className="field">
        <span>月图片额度</span>
        <input
          min={0}
          type="number"
          value={form.monthlyImageCap}
          onChange={(event) => setForm({ ...form, monthlyImageCap: Number(event.target.value) })}
        />
      </label>
      <label className="field">
        <span>月视频额度</span>
        <input
          min={0}
          type="number"
          value={form.monthlyVideoCap}
          onChange={(event) => setForm({ ...form, monthlyVideoCap: Number(event.target.value) })}
        />
      </label>
      <label className="field">
        <span>并发任务上限</span>
        <input
          min={1}
          type="number"
          value={form.maxConcurrent}
          onChange={(event) => setForm({ ...form, maxConcurrent: Number(event.target.value) })}
        />
      </label>
      <button className="primary-button" type="submit">
        <Save size={17} />
        保存额度
      </button>
    </form>
  );
}
