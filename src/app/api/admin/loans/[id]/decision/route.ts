import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";
import { postTransaction, LedgerError, monthlyPaymentCents } from "@/lib/ledger";

type Body = { action?: "approve" | "decline"; aprBps?: number };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  const action = body?.action;
  if (action !== "approve" && action !== "decline") return fail("Invalid action.");

  const loan = await prisma.loan.findUnique({ where: { id }, include: { user: { include: { accounts: true } } } });
  if (!loan) return fail("Loan not found.", 404);
  if (loan.status !== "PENDING") return fail("This application was already processed.");

  const decidedByName = `${admin.firstName} ${admin.lastName}`;
  const now = new Date();

  if (action === "decline") {
    await prisma.loan.update({
      where: { id },
      data: { status: "DECLINED", decidedAt: now, decidedByName },
    });
    await prisma.notification.create({
      data: {
        userId: loan.userId,
        type: "LOAN",
        title: "Loan application declined",
        body: `Your $${(loan.amount / 100).toLocaleString("en-US")} application was not approved this time. You're welcome to apply again.`,
      },
    });
    return ok({ ok: true, status: "DECLINED" });
  }

  // approve
  const aprBps = body?.aprBps;
  if (aprBps === undefined || !Number.isInteger(aprBps) || aprBps < 100 || aprBps > 3600) {
    return fail("APR must be between 1% and 36%.");
  }
  const monthly = monthlyPaymentCents(loan.amount, aprBps, loan.termMonths);

  const checking = loan.user.accounts.find((a) => a.type === "CHECKING" && a.status === "ACTIVE");
  if (!checking) return fail("Customer has no active checking account to disburse into.");

  try {
    await prisma.$transaction(async (tx) => {
      await postTransaction(tx, {
        accountId: checking.id,
        type: "CREDIT",
        amountCents: loan.amount,
        category: "LOAN",
        description: `Loan disbursement — ${loan.termMonths} month term`,
      });
      await tx.loan.update({
        where: { id },
        data: { status: "APPROVED", aprBps, monthlyPayment: monthly, decidedAt: now, decidedByName },
      });
    });

    await prisma.notification.create({
      data: {
        userId: loan.userId,
        type: "LOAN",
        title: "Loan approved — funds deposited",
        body: `Your $${(loan.amount / 100).toLocaleString("en-US")} loan was approved at ${(aprBps / 100).toFixed(2)}% APR. Estimated payment: $${(monthly / 100).toFixed(2)}/mo for ${loan.termMonths} months. Funds are in your checking account.`,
      },
    });

    return ok({ ok: true, status: "APPROVED", monthlyPaymentCents: monthly });
  } catch (err) {
    if (err instanceof LedgerError) return fail(err.message);
    throw err;
  }
}
