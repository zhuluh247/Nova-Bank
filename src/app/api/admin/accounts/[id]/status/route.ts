import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { action?: "freeze" | "unfreeze" };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  if (body?.action !== "freeze" && body?.action !== "unfreeze") return fail("Invalid action.");

  const account = await prisma.account.findUnique({ where: { id } });
  if (!account) return fail("Account not found.", 404);

  await prisma.account.update({
    where: { id },
    data: { status: body.action === "freeze" ? "FROZEN" : "ACTIVE" },
  });

  await prisma.notification.create({
    data: {
      userId: account.userId,
      type: "ACCOUNT",
      title: body.action === "freeze" ? "Account frozen" : "Account unfrozen",
      body: `Your ${account.type === "CHECKING" ? "checking" : "savings"} account was ${
        body.action === "freeze" ? "frozen by Nova operations — money movement is paused" : "unfrozen and fully active again"
      }.`,
    },
  });

  return ok({ ok: true });
}
