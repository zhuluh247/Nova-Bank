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

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);

  const amountCents = body?.amountCents;
  const type = body?.type;
  if (type !== "CREDIT" && type !== "DEBIT") return fail("Choose credit or debit.");
  if (!amountCents || !Number.isInteger(amountCents) || amountCents <= 0) {
    return fail("Enter a valid amount greater than $0.00.");
  }
  if (amountCents > 1_000_000_00) return fail("Amounts are capped at $1,000,000.00.");

  const account = await prisma.account.findFirst({
    where: { id: body?.accountId ?? "", userId: id },
  });
  if (!account) return fail("Account not found for this customer.", 404);

  const memo = (body?.memo ?? "").trim().slice(0, 140);
  const description = memo
    ? memo
    : `Account adjustment by Nova operations (${admin.firstName} ${admin.lastName})`;
  const category = (body?.category ?? "ADJUSTMENT") as never;

  try {
    const txn = await prisma.$transaction(async (tx) =>
      postTransaction(tx, {
        accountId: account.id,
        type,
        amountCents,
        category,
        description,
      })
    );

    await prisma.notification.create({
      data: {
        userId: id,
        type: "TRANSACTION",
        title: `${type === "CREDIT" ? "Credit" : "Debit"} posted to your account`,
        body: `${type === "CREDIT" ? "+" : "−"}$${(amountCents / 100).toFixed(2)} — ${description}. ${account.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(account.accountNumber)} now at $${((account.balance + (type === "CREDIT" ? amountCents : -amountCents)) / 100).toFixed(2)}.`,
      },
    });

    return ok({ ok: true, reference: txn.reference, balanceAfter: txn.balanceAfter });
  } catch (err) {
    if (err instanceof LedgerError) return fail(err.message);
    throw err;
  }
}
