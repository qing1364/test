import fs from "node:fs/promises";
import path from "node:path";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AssetKind, AssetStatus } from "@prisma/client";
import { nanoid } from "nanoid";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function s3Client() {
  if (!env.S3_ENABLED) return null;

  return new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? ""
    }
  });
}

export function retentionDate() {
  return new Date(Date.now() + env.ASSET_RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

export function validateUpload(contentType: string, byteSize: number) {
  const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;

  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    throw new Error("仅支持 JPG、PNG、WEBP、GIF 图片");
  }

  if (byteSize <= 0 || byteSize > maxBytes) {
    throw new Error(`图片大小不能超过 ${env.MAX_UPLOAD_MB}MB`);
  }
}

export async function createUploadIntent(input: {
  organizationId: string;
  userId: string;
  fileName: string;
  contentType: string;
  byteSize: number;
}) {
  validateUpload(input.contentType, input.byteSize);

  const extension = path.extname(input.fileName) || ".bin";
  const storageKey = [
    "organizations",
    input.organizationId,
    "source",
    `${Date.now()}-${nanoid(8)}${extension}`
  ].join("/");

  const asset = await prisma.asset.create({
    data: {
      organizationId: input.organizationId,
      createdById: input.userId,
      kind: AssetKind.SOURCE_IMAGE,
      fileName: input.fileName,
      contentType: input.contentType,
      byteSize: input.byteSize,
      storageKey,
      expiresAt: retentionDate()
    }
  });

  const client = s3Client();

  if (client) {
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: storageKey,
        ContentType: input.contentType,
        ContentLength: input.byteSize
      }),
      { expiresIn: 60 * 10 }
    );

    return {
      asset,
      upload: {
        method: "PUT",
        url: uploadUrl,
        headers: { "Content-Type": input.contentType },
        mode: "s3"
      }
    };
  }

  return {
    asset,
    upload: {
      method: "PUT",
      url: `/api/assets/${asset.id}/upload`,
      headers: { "Content-Type": input.contentType },
      mode: "local"
    }
  };
}

export async function saveLocalUpload(assetId: string, organizationId: string, bytes: Buffer) {
  const asset = await prisma.asset.findFirstOrThrow({
    where: {
      id: assetId,
      organizationId,
      status: AssetStatus.PENDING_UPLOAD
    }
  });

  validateUpload(asset.contentType, bytes.byteLength);

  const fullPath = path.join(process.cwd(), "storage", "uploads", asset.storageKey);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, bytes);

  return prisma.asset.update({
    where: { id: asset.id },
    data: {
      status: AssetStatus.READY,
      byteSize: bytes.byteLength,
      publicUrl: `/api/assets/${asset.id}/upload`
    }
  });
}

export async function markS3UploadReady(assetId: string, organizationId: string) {
  const asset = await prisma.asset.findFirstOrThrow({
    where: { id: assetId, organizationId }
  });

  return prisma.asset.update({
    where: { id: asset.id },
    data: { status: AssetStatus.READY }
  });
}

export async function readAssetBytes(assetId: string) {
  const asset = await prisma.asset.findUniqueOrThrow({ where: { id: assetId } });

  if (asset.status !== AssetStatus.READY) {
    throw new Error("源文件尚未上传完成");
  }

  const client = s3Client();
  if (client) {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: asset.storageKey
      })
    );
    const chunks: Uint8Array[] = [];
    for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return { asset, bytes: Buffer.concat(chunks) };
  }

  const fullPath = path.join(process.cwd(), "storage", "uploads", asset.storageKey);
  const bytes = await fs.readFile(fullPath);
  return { asset, bytes };
}

export async function createResultAsset(input: {
  organizationId: string;
  jobId: string;
  kind: "GENERATED_IMAGE" | "GENERATED_VIDEO";
  fileName: string;
  contentType: string;
  publicUrl: string;
}) {
  return prisma.asset.create({
    data: {
      organizationId: input.organizationId,
      jobId: input.jobId,
      kind: input.kind,
      status: AssetStatus.READY,
      fileName: input.fileName,
      contentType: input.contentType,
      byteSize: 0,
      storageKey: `remote/${input.jobId}/${input.fileName}`,
      publicUrl: input.publicUrl,
      expiresAt: retentionDate()
    }
  });
}
