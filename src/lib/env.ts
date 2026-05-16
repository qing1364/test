import { loadEnvConfig } from "@next/env";
import { z } from "zod";

loadEnvConfig(process.cwd());

const stringBoolean = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === "boolean") return value;
    return ["1", "true", "yes", "on"].includes(value.toLowerCase());
  });

const envSchema = z.object({
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  APP_BASE_URL: z.string().default("http://localhost:3000"),
  SESSION_SECRET: z.string().default("dev-session-secret-change-me"),
  DIFY_BASE_URL: z.string().default("https://api.dify.ai/v1"),
  DIFY_API_KEY: z.string().default(""),
  DIFY_CLOTHING_TRY_ON_API_KEY: z.string().default(""),
  DIFY_CUSTOMER_SERVICE_API_KEY: z.string().default(""),
  DIFY_RESPONSE_MODE: z.enum(["blocking", "streaming"]).default("blocking"),
  DIFY_WORKFLOW_VERSION: z.string().default("服装上身@2026-05-15"),
  ASSET_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(10),
  QUEUE_DRIVER: z.enum(["bullmq", "inline"]).default("bullmq"),
  S3_ENABLED: stringBoolean.default(false),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("dify-assets"),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: stringBoolean.default(true)
});

export const env = envSchema.parse(process.env);
