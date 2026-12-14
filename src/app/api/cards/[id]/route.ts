import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireActiveUser } from "@/lib/api";

type Body = { action?: "freeze" | "unfreeze" };

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  if (body?.action !== "freeze" && body?.action !== "unfreeze") {
    return fail("Invalid action.");
  }

  const card = await prisma.card.findFirst({
    where: { id, userId: user.id },
  });
  if (!card) return fail("Card not found.", 404);

  const updated = await prisma.card.update({
    where: { id },
    data: { status: body.action === "freeze" ? "FROZEN" : "ACTIVE" },
  });

  if (body.action === "freeze") {
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "CARD",
        title: "Card frozen",
        body: `Your virtual card ending ${card.last4} was frozen. New purchases will be declined until you unfreeze it.`,
      },
    });
  } else {
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "CARD",
        title: "Card unfrozen",
        body: `Your virtual card ending ${card.last4} is active again.`,
      },
    });
  }

  return ok({ ok: true, status: updated.status });
}
