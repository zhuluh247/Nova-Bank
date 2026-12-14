import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";
import { postTransaction, LedgerError } from "@/lib/ledger";
import { maskAccount } from "@/lib/money";

type Body = {
  accountId?: string;
  type?: "CREDIT" | "DEBIT";
  amountCents?: number;
  memo?: string;
  category?: string;
};

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const amountCents = body?.amountCents;
  const type = body?.type;
  if (type !== "CREDIT" && type !== "DEBIT") return fail("Choose credit or debit.");
  if (!amountCents || !Number.isInteger(amountCents) || amountCents <= 0) {
    return fail("Enter a valid amount greater than $0.00.");
  }
  if (amountCents > 1_000_000_00) return fail("Amounts are capped at $1,000,000.00.");

  const account = await prisma.account.findUnique({
    where: { id: body?.accountId ?? "" },
    include: { user: { select: { id: true, firstName: true, lastName: true } } },
  });
  if (!account) return fail("Account not found.", 404);

  const memo = (body?.memo ?? "").trim().slice(0, 140);
  const description = memo || `Manual ${type.toLowerCase()} posted by Nova operations`;

  try {
    const txn = await prisma.$transaction(async (tx) =>
      postTransaction(tx, {
        accountId: account.id,
        type,
        amountCents,
        category: (body?.category ?? "ADJUSTMENT") as never,
        description,
      })
    );

    await prisma.notification.create({
      data: {
        userId: account.userId,
        type: "TRANSACTION",
        title: `${type === "CREDIT" ? "Credit" : "Debit"} posted to your account`,
        body: `${type === "CREDIT" ? "+" : "−"}$${(amountCents / 100).toFixed(2)} — ${description}`,
      },
    });

    return ok({
      ok: true,
      reference: txn.reference,
      customer: `${account.user.firstName} ${account.user.lastName}`,
    });
  } catch (err) {
    if (err instanceof LedgerError) return fail(err.message);
    throw err;
  }
}
