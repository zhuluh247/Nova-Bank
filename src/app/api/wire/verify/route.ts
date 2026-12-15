import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, safe, requireActiveUser } from "@/lib/api";
import { setWireVerified, otpCode } from "@/lib/session";

type Body = { password?: string; code?: string };

async function handler(req: Request): Promise<Response> {
  const user = await requireActiveUser();
  if (!user) return fail("Please sign in to continue.", 401);

  const body = await readJson<Body>(req);
  const password = body?.password ?? "";
  const code = (body?.code ?? "").trim();
  if (!password || !code) return fail("Enter your password and the 6-digit code.");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return fail("Incorrect password. Please try again.", 401);

  if (code !== otpCode()) {
    return fail("That code is incorrect. Check the digits and try again.", 401);
  }

  await setWireVerified(user.id);
  return ok({ ok: true });
}

export async function POST(req: Request) {
  return safe(() => handler(req));
}
