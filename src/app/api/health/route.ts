import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api";

export async function GET() {
  const time = new Date().toISOString();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({ status: "ok", db: "up", service: "nova-bank", time });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error("[health] database check failed:", detail);
    // Keep returning 200: Render's health check must not restart the service
    // while the database (e.g. a sleeping Neon compute) is warming up.
    return ok({ status: "ok", db: "down", service: "nova-bank", time, detail });
  }
}
