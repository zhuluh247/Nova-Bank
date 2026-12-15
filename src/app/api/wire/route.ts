import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, safe, requireActiveUser } from "@/lib/api";
import { getWireVerifiedUserId } from "@/lib/session";
import { postTransaction, LedgerError } from "@/lib/ledger";
import { MAX_TXN_CENTS } from "@/lib/constants";

type Body = {
  beneficiaryName?: string;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
  amount?: string | number;
  memo?: string;
};

const centsFromAmount = (raw: string | number): number => {
  const value = typeof raw === "number" ? raw : Number.parseFloat(String(raw).replace(/[$,\s]/g, ""));
  if (!Number.isFinite(value)) return NaN;
  return Math.round(value * 100);
};

const usd = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

async function handler(req: Request): Promise<Response> {
  const user = await requireActiveUser();
  if (!user) return fail("Please sign in to continue.", 401);

  // The wire page grants a short-lived authorization after password + OTP.
  const wireUserId = await getWireVerifiedUserId();
  if (!wireUserId || wireUserId !== user.id) {
    return fail("For your security, verify your password and code before sending a wire.", 403);
  }

  const body = await readJson<Body>(req);
  const beneficiaryName = (body?.beneficiaryName ?? "").trim();
  const bankName = (body?.bankName ?? "").trim();
  const routingNumber = (body?.routingNumber ?? "").replace(/\D/g, "");
  const accountNumber = (body?.accountNumber ?? "").replace(/\D/g, "");
  const memo = (body?.memo ?? "").trim().slice(0, 140);
  const amountCents = centsFromAmount(body?.amount ?? "");

  if (beneficiaryName.length < 2) return fail("Enter the beneficiary's full name.");
  if (bankName.length < 2) return fail("Enter the beneficiary bank's name.");
  if (routingNumber.length !== 9) return fail("A U.S. routing number is exactly 9 digits.");
  if (accountNumber.length < 4 || accountNumber.length > 17) {
    return fail("Account numbers are between 4 and 17 digits.");
  }
  if (!Number.isFinite(amountCents) || amountCents <= 0) return fail("Enter a valid amount.");
  if (amountCents > MAX_TXN_CENTS) return fail("Wire transfers are capped at $1,000,000.00 per transfer.");

  const checking = await prisma.account.findFirst({
    where: { userId: user.id, type: "CHECKING", status: "ACTIVE" },
  });
  if (!checking) return fail("No active checking account found.", 404);

  if (checking.balance < amountCents) {
    return fail(`Insufficient funds. Available balance is ${usd(checking.balance)}.`);
  }

  const label = `${beneficiaryName} — ${bankName}`;
  const txn = await prisma.$transaction(async (tx) => {
    const posted = await postTransaction(tx, {
      accountId: checking.id,
      type: "DEBIT",
      amountCents,
      category: "WIRE",
      description: `Wire transfer to ${label}`,
    });
    await tx.notification.create({
      data: {
        userId: user.id,
        type: "TRANSACTION",
        title: `Wire transfer sent — ${usd(amountCents)}`,
        body: `To ${beneficiaryName} at ${bankName}. Reference ${posted.reference}.`,
      },
    });
    return posted;
  });

  return ok({
    ok: true,
    reference: txn.reference,
    amountCents,
    balanceAfter: txn.balanceAfter,
    beneficiaryName,
    bankName,
    memo,
    accountLast4: accountNumber.slice(-4),
  });
}

export async function POST(req: Request) {
  return safe(async () => {
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof LedgerError) return fail(err.message, err.status);
      throw err;
    }
  });
}
