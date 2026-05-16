import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "@/lib/env";
import { processGenerationJob } from "@/worker/process-generation-job";

const QUEUE_NAME = "generation-jobs";

let queue: Queue<{ jobId: string }> | null = null;
let connection: IORedis | null = null;

function getConnection() {
  connection ??= new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null
  });
  return connection;
}

export function getGenerationQueue() {
  queue ??= new Queue<{ jobId: string }>(QUEUE_NAME, {
    connection: getConnection()
  });
  return queue;
}

export async function enqueueGenerationJob(jobId: string) {
  if (env.QUEUE_DRIVER === "inline") {
    setTimeout(() => {
      void processGenerationJob(jobId);
    }, 0);
    return;
  }

  await getGenerationQueue().add(
    "run-dify-workflow",
    { jobId },
    {
      attempts: 2,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 500
    }
  );
}

export const generationQueueName = QUEUE_NAME;
