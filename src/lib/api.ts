import { NextResponse } from "next/server";
import type { User } from "@/generated/prisma/client";
import { getSessionUser } from "./session";

export function ok<T>(data: T, init?: number) {
  return NextResponse.json(data, { status: init ?? 200 });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Wrap a route handler so unexpected errors (e.g. database failures) return a
 * JSON body with the message instead of an empty 500 page, which the client
 * UI would surface as a generic "Network error — please try again."
 */
export async function safe(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    console.error("[api] unhandled error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

/** Returns the session user only when ACTIVE — API mutation guard for regular users. */
export async function requireActiveUser(): Promise<User | null> {
  const user = await getSessionUser();
  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

/** Returns the session user only when they are an ACTIVE admin. */
export async function requireAdmin(): Promise<User | null> {
  const user = await getSessionUser();
  if (!user || user.status !== "ACTIVE" || user.role !== "ADMIN") return null;
  return user;
}
