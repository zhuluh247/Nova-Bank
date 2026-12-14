import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { action?: "freeze" | "unfreeze"; dailyLimitCents?: number };

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);

  const card = await prisma.card.findUnique({ where: { id } });
  if (!card) return fail("Card not found.", 404);

  const data: { status?: "ACTIVE" | "FROZEN"; dailyLimit?: number } = {};
  if (body?.action === "freeze") data.status = "FROZEN";
  if (body?.action === "unfreeze") data.status = "ACTIVE";
  if (body?.dailyLimitCents) {
    const limit = body.dailyLimitCents;
    if (!Number.isInteger(limit) || limit < 10_000 || limit > 100_000_00) {
      return fail("Daily limit must be between $100 and $10,000.");
    }
    data.dailyLimit = limit;
  }
  if (Object.keys(data).length === 0) return fail("Nothing to update.");

  await prisma.card.update({ where: { id }, data });

  if (data.status) {
    await prisma.notification.create({
      data: {
        userId: card.userId,
        type: "CARD",
        title: data.status === "FROZEN" ? "Card frozen by Nova operations" : "Card re-activated",
        body: `Your virtual card ending ${card.last4} was ${
          data.status === "FROZEN" ? "frozen" : "re-activated"
        } by a Nova administrator.`,
      },
    });
  }

  return ok({ ok: true });
}
