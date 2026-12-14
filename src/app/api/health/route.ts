import { ok } from "@/lib/api";

export async function GET() {
  return ok({ status: "ok", service: "nova-bank", time: new Date().toISOString() });
}
