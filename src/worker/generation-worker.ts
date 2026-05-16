import { Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "@/lib/env";
import { generationQueueName } from "@/lib/queue";
import { processGenerationJob } from "@/worker/process-generation-job";

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null
});

const worker = new Worker<{ jobId: string }>(
  generationQueueName,
  async (job) => {
    await processGenerationJob(job.data.jobId);
  },
  {
    connection,
    concurrency: 2
  }
);

worker.on("completed", (job) => {
  console.log(`Generation job completed: ${job.data.jobId}`);
});

worker.on("failed", (job, error) => {
  console.error(`Generation job failed: ${job?.data.jobId}`, error);
});

console.log(`Generation worker started for queue: ${generationQueueName}`);
