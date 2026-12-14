import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireActiveUser } from "@/lib/api";
import { postTransaction, LedgerError } from "@/lib/ledger";
import { makeReference } from "@/lib/ledger";

type Body = {
  amountCents?: number;
  toEmail?: string;
  fromAccountId?: string;
  memo?: string;
};

export async function POST(req: Request) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const amountCents = body?.amountCents;
  const toEmail = (body?.toEmail ?? "").trim().toLowerCase();
  const fromAccountId = body?.fromAccountId ?? "";
  const memo = (body?.memo ?? "").trim().slice(0, 80) || null;

  if (!amountCents || !Number.isInteger(amountCents) || amountCents <= 0) {
    return fail("Enter a valid amount.");
  }
  if (amountCents > 1_000_000_00) return fail("Transfers are capped at $1,000,000.00 per transaction.");

  const sender = await prisma.user.findUnique({
    where: { id: user.id },
    include: { accounts: true },
  });
  if (!sender) return fail("Unauthorized", 401);

  const fromAccount = sender.accounts.find((a) => a.id === fromAccountId);
  if (!fromAccount) return fail("Select a valid source account.");
  if (fromAccount.status !== "ACTIVE") return fail("That account is frozen — transfers are disabled.");

  const recipient = await prisma.user.findUnique({
    where: { email: toEmail },
    include: { accounts: { where: { status: "ACTIVE" } } },
  });

  if (!recipient || recipient.id === user.id) {
    return fail("No Nova customer found with that email.");
  }
  if (recipient.status !== "ACTIVE") {
    return fail("The recipient's account can't receive transfers right now.");
  }
  const toAccount =
    recipient.accounts.find((a) => a.type === "CHECKING") ?? recipient.accounts[0];
  if (!toAccount) return fail("The recipient has no active account.");

  const fromLabel = fromAccount.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings";
  const toLabel = toAccount.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings";
  const ref = makeReference();

  try {
    const result = await prisma.$transaction(async (tx) => {
      const outTx = await postTransaction(tx, {
        accountId: fromAccount.id,
        type: "DEBIT",
        amountCents,
        category: "P2P",
        description: memo
          ? `Transfer to ${recipient.firstName} ${recipient.lastName} — ${memo}`
          : `Transfer to ${recipient.firstName} ${recipient.lastName}`,
      });
      const inTx = await postTransaction(tx, {
        accountId: toAccount.id,
        type: "CREDIT",
        amountCents,
        category: "P2P",
        description: memo
          ? `Transfer from ${sender.firstName} ${sender.lastName} — ${memo}`
          : `Transfer from ${sender.firstName} ${sender.lastName}`,
      });
      const transfer = await tx.transfer.create({
        data: {
          fromUserId: sender.id,
          toUserId: recipient.id,
          fromAccountId: fromAccount.id,
          toAccountId: toAccount.id,
          amount: amountCents,
          memo,
          status: "COMPLETED",
        },
      });
      return { outTx, inTx, transfer };
    });

    await prisma.notification.createMany({
      data: [
        {
          userId: sender.id,
          type: "TRANSFER",
          title: `Sent ${("$" + (amountCents / 100).toFixed(2))} to ${recipient.firstName} ${recipient.lastName}`,
          body: `Debited from ${fromLabel}. Reference ${ref}.`,
        },
        {
          userId: recipient.id,
          type: "TRANSFER",
          title: `Received ${("$" + (amountCents / 100).toFixed(2))} from ${sender.firstName} ${sender.lastName}`,
          body: memo ? `Deposited to ${toLabel}. "${memo}" — Reference ${ref}.` : `Deposited to ${toLabel}. Reference ${ref}.`,
        },
      ],
    });

    return ok({
      ok: true,
      reference: ref,
      toEmail: recipient.email,
      toName: `${recipient.firstName} ${recipient.lastName}`,
      transferId: result.transfer.id,
    });
  } catch (err) {
    if (err instanceof LedgerError) return fail(err.message);
    throw err;
  }
}
