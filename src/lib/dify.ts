import { env } from "@/lib/env";

type DifyUploadedFile = {
  id: string;
  name: string;
  size: number;
  mime_type?: string | null;
};

type DifyRunResponse = {
  task_id?: string;
  workflow_run_id?: string;
  data?: {
    id?: string;
    workflow_id?: string;
    status?: string;
    outputs?: Record<string, unknown>;
    error?: string;
  };
};

type DifyChatResponse = {
  event?: string;
  task_id?: string;
  id?: string;
  message_id?: string;
  conversation_id?: string;
  mode?: string;
  answer?: string;
  metadata?: Record<string, unknown>;
  created_at?: number;
};

function parseDifySse(text: string): DifyChatResponse {
  const events = text
    .split("\n\n")
    .map((block) => block.split("\n").find((line) => line.startsWith("data: ")))
    .filter((line): line is string => Boolean(line))
    .map((line) => {
      try {
        return JSON.parse(line.slice(6)) as DifyChatResponse & {
          data?: { answer?: string; outputs?: Record<string, unknown> };
        };
      } catch {
        return null;
      }
    })
    .filter((event): event is DifyChatResponse & { data?: { answer?: string; outputs?: Record<string, unknown> } } =>
      Boolean(event)
    );

  const workflowFinished = [...events].reverse().find((event) => event.event === "workflow_finished");
  const messageEvents = events.filter((event) => event.event === "message" && event.answer);
  const answer =
    workflowFinished?.data?.answer ??
    (workflowFinished?.data?.outputs?.answer as string | undefined) ??
    messageEvents.map((event) => event.answer).join("") ??
    "";
  const lastEvent = workflowFinished ?? [...events].reverse().find((event) => event.conversation_id) ?? {};

  return {
    event: workflowFinished?.event ?? "message",
    task_id: lastEvent.task_id,
    id: lastEvent.id,
    message_id: lastEvent.message_id,
    conversation_id: lastEvent.conversation_id,
    answer,
    metadata: workflowFinished?.metadata ?? {}
  };
}

function clothingApiKey() {
  return env.DIFY_CLOTHING_TRY_ON_API_KEY || env.DIFY_API_KEY;
}

function difyHeaders(apiKey: string, label: string) {
  if (!apiKey) {
    throw new Error(`${label} 未配置，无法调用 Dify`);
  }

  return {
    Authorization: `Bearer ${apiKey}`
  };
}

export async function uploadFileToDify(input: {
  bytes: Buffer;
  fileName: string;
  contentType: string;
  user: string;
}) {
  const form = new FormData();
  form.append("user", input.user);
  form.append("file", new Blob([new Uint8Array(input.bytes)], { type: input.contentType }), input.fileName);

  const response = await fetch(`${env.DIFY_BASE_URL.replace(/\/$/, "")}/files/upload`, {
    method: "POST",
    headers: difyHeaders(clothingApiKey(), "DIFY_CLOTHING_TRY_ON_API_KEY"),
    body: form
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Dify 文件上传失败：${response.status} ${text}`);
  }

  return (await response.json()) as DifyUploadedFile;
}

export async function runClothingWorkflow(input: {
  uploadFileId: string;
  user: string;
}) {
  const response = await fetch(`${env.DIFY_BASE_URL.replace(/\/$/, "")}/workflows/run`, {
    method: "POST",
    headers: {
      ...difyHeaders(clothingApiKey(), "DIFY_CLOTHING_TRY_ON_API_KEY"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      inputs: {
        fuzhuang: {
          type: "image",
          transfer_method: "local_file",
          upload_file_id: input.uploadFileId
        }
      },
      response_mode: env.DIFY_RESPONSE_MODE,
      user: input.user
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Dify 工作流执行失败：${response.status} ${text}`);
  }

  return (await response.json()) as DifyRunResponse;
}

export async function sendCustomerServiceMessage(input: {
  query: string;
  user: string;
  conversationId?: string | null;
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  const response = await fetch(`${env.DIFY_BASE_URL.replace(/\/$/, "")}/chat-messages`, {
    method: "POST",
    headers: {
      ...difyHeaders(env.DIFY_CUSTOMER_SERVICE_API_KEY, "DIFY_CUSTOMER_SERVICE_API_KEY"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      inputs: {},
      query: input.query,
      response_mode: "streaming",
      user: input.user,
      conversation_id: input.conversationId ?? "",
      auto_generate_name: true
    }),
    signal: controller.signal
  }).finally(() => clearTimeout(timeout));

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Dify 客服对话失败：${response.status} ${text}`);
  }

  return parseDifySse(await response.text());
}

export function extractWorkflowOutputs(response: DifyRunResponse) {
  const outputs = response.data?.outputs ?? {};
  const outputValues = Object.values(outputs);
  const imageFiles = outputValues.flatMap((value) => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") return [value];
    return [];
  });

  const firstImage = imageFiles.find((file) => {
    if (!file || typeof file !== "object") return false;
    const candidate = file as Record<string, unknown>;
    const mime = String(candidate.mime_type ?? candidate.mimeType ?? "");
    const url = String(candidate.url ?? candidate.remote_url ?? "");
    return mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);
  }) as Record<string, unknown> | undefined;

  const stringValues = outputValues.filter((value): value is string => typeof value === "string");
  const videoUrl =
    (outputs["视频链接"] as string | undefined) ??
    (outputs["video_url"] as string | undefined) ??
    stringValues.find((value) => /^https?:\/\//.test(value) && /\.(mp4|mov|webm)(\?.*)?$/i.test(value));

  const imageUrl =
    (firstImage?.url as string | undefined) ??
    (firstImage?.remote_url as string | undefined) ??
    (firstImage?.preview_url as string | undefined);

  return {
    taskId: response.task_id,
    workflowRunId: response.workflow_run_id ?? response.data?.id,
    imageUrl,
    videoUrl,
    rawOutputs: outputs
  };
}
