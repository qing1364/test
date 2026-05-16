import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400, code = "BAD_REQUEST") {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonError(error.issues[0]?.message ?? "Invalid request", 422, "VALIDATION_ERROR");
  }

  if (error instanceof Error) {
    return jsonError(error.message, 500, "INTERNAL_ERROR");
  }

  return jsonError("Unexpected error", 500, "INTERNAL_ERROR");
}
