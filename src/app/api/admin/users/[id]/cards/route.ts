import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";
import { generateCardNumber } from "@/lib/ledger";
import { maskAccount } from "@/lib/money";

type Body = { accountId?: string; dailyLimitCents?: number };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);

  const account = await prisma.account.findFirst({
    where: { id: body?.accountId ?? "", userId: id },
  });
  if (!account) return fail("Account not found for this customer.", 404);

  const limit = body?.dailyLimitCents;
  if (!limit || !Number.isInteger(limit) || limit < 10_000 || limit > 100_000_00) {
    return fail("Daily limit must be between $100 and $10,000.");
  }

  const number = generateCardNumber();
  const now = new Date();
  const expYear = now.getFullYear() + 4;
  const expMonth = now.getMonth() + 1;
  const cvv = String(Math.floor(100 + Math.random() * 900));

  const cardOwner = await prisma.user.findUniqueOrThrow({ where: { id } });

  const card = await prisma.card.create({
    data: {
      userId: id,
      accountId: account.id,
      number,
      last4: number.slice(-4),
      brand: "VISA",
      holder: `${cardOwner.firstName} ${cardOwner.lastName}`.toUpperCase(),
      expMonth,
      expYear,
      cvv,
      status: "ACTIVE",
      dailyLimit: limit,
    },
  });

  await prisma.notification.create({
    data: {
      userId: id,
      type: "CARD",
      title: "New virtual card issued",
      body: `A Visa debit card ending ${card.last4} was issued for your ${account.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"} ${maskAccount(account.accountNumber)} with a ${("$" + (limit / 100).toFixed(2))} daily limit.`,
    },
  });

  return ok({ ok: true, cardId: card.id, last4: card.last4 });
}
