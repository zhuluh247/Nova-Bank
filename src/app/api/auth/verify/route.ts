import { prisma } from "@/lib/prisma";
import { ok, fail, readJson } from "@/lib/api";
import { getOtpPendingUserId, createSession, clearOtp, otpCode } from "@/lib/session";

type Body = { code?: string };

export async function POST(req: Request) {
  const body = await readJson<Body>(req);
  const userId = await getOtpPendingUserId();
  if (!userId) return fail("Verification session expired. Please sign in again.", 440);

  const code = (body?.code ?? "").trim();
  if (code !== otpCode()) {
    return fail("That code is incorrect. Check the digits and try again.", 401);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return fail("Account not found.", 404);
  if (user.status === "FROZEN") {
    await clearOtp();
    return fail("This account has been suspended. Contact support for assistance.", 403);
  }

  await createSession(user.id);
  await clearOtp();
  return ok({
    ok: true,
    redirect: user.role === "ADMIN" ? "/admin" : "/dashboard",
  });
}
