import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getApiContext } from "@/lib/auth";
import { jsonError, jsonOk, handleRouteError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { markS3UploadReady, saveLocalUpload } from "@/lib/storage";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { id } = await params;
    const bytes = Buffer.from(await request.arrayBuffer());
    const asset = await saveLocalUpload(id, context.organization.id, bytes);
    return jsonOk({ asset: { id: asset.id, status: asset.status } });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(_request: NextRequest, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { id } = await params;
    const asset = await markS3UploadReady(id, context.organization.id);
    return jsonOk({ asset: { id: asset.id, status: asset.status } });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const context = await getApiContext();
    if (!context) return jsonError("请先登录", 401, "UNAUTHORIZED");

    const { id } = await params;
    const asset = await prisma.asset.findFirst({
      where: { id, organizationId: context.organization.id }
    });

    if (!asset) return jsonError("文件不存在", 404, "NOT_FOUND");
    if (asset.publicUrl?.startsWith("http")) {
      return NextResponse.redirect(asset.publicUrl);
    }

    const fullPath = path.join(process.cwd(), "storage", "uploads", asset.storageKey);
    const bytes = await fs.readFile(fullPath);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": asset.contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, max-age=300"
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
