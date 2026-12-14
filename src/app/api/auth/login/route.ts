import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, readJson } from "@/lib/api";
import { setOtpPending } from "@/lib/session";

type Body = { email?: string; password?: string };

export async function POST(req: Request) {
  const body = await readJson<Body>(req);
  if (!body) return fail("Invalid request");

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !password) return fail("Enter your email and password.");

  const user = await prisma.user.findUnique({ where: { email } });
  // Uniform error to avoid account enumeration
  if (!user) return fail("Incorrect email or password.", 401);

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return fail("Incorrect email or password.", 401);

  if (user.status === "FROZEN") {
    return fail("This account has been suspended. Contact support for assistance.", 403);
  }

  await setOtpPending(user.id);
  return ok({ ok: true, next: "/verify" });
}
