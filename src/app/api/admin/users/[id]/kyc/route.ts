import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { action?: "verify" | "reject" | "reset" };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);

  const map = {
    verify: "VERIFIED",
    reject: "REJECTED",
    reset: "PENDING",
  } as const;
  const status = map[body?.action as keyof typeof map];
  if (!status) return fail("Invalid action.");

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return fail("User not found.", 404);

  await prisma.user.update({ where: { id }, data: { kycStatus: status } });

  if (status === "VERIFIED") {
    await prisma.notification.create({
      data: {
        userId: id,
        type: "ACCOUNT",
        title: "Identity verified",
        body: "Your identity has been verified — loans and additional cards are now available to you.",
      },
    });
  } else if (status === "REJECTED") {
    await prisma.notification.create({
      data: {
        userId: id,
        type: "ACCOUNT",
        title: "Identity verification rejected",
        body: "We could not verify your identity with the details on file. Contact support for next steps.",
      },
    });
  }

  return ok({ ok: true, kycStatus: status });
}
