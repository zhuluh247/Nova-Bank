import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";

export class LedgerError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function makeReference(): string {
  const rand = Array.from({ length: 6 }, () =>
    "0123456789ABCDEFGHJKMNPQRSTUVWXYZ".charAt(Math.floor(Math.random() * 32))
  ).join("");
  return `NOVA-${Date.now().toString(36).toUpperCase()}${rand}`;
}

const ACCOUNT_ALPHABET = "0123456789";

export function generateAccountNumber(prefix = "40"): string {
  const rest = Array.from({ length: 8 }, () =>
    ACCOUNT_ALPHABET.charAt(Math.floor(Math.random() * 10))
  ).join("");
  return `${prefix}${rest}`;
}

export async function generateUniqueAccountNumber(prefix = "40"): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const candidate = generateAccountNumber(prefix);
    const exists = await prisma.account.findUnique({ where: { accountNumber: candidate } });
    if (!exists) return candidate;
  }
  throw new LedgerError("Could not allocate an account number", 500);
}

/** Luhn-valid 16-digit Visa-style test number (demo only, non-functional). */
export function generateCardNumber(): string {
  const base = "4091" + Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join("");
  let sum = 0;
  for (let i = 0; i < base.length; i++) {
    let d = Number(base[base.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  const check = (10 - (sum % 10)) % 10;
  const number = `${base}${check}`;
  return number;
}

type PostTxInput = {
  accountId: string;
  type: "CREDIT" | "DEBIT";
  amountCents: number;
  category: string;
  description: string;
  status?: "COMPLETED" | "PENDING" | "FAILED";
};

/**
 * Posts a transaction and updates the account balance atomically inside the
 * caller's transaction. Amount must be positive cents. DEBIT requires funds.
 */
export async function postTransaction(
  tx: Prisma.TransactionClient,
  input: PostTxInput
) {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new LedgerError("Amount must be a positive number");
  }
  const account = await tx.account.findUnique({ where: { id: input.accountId } });
  if (!account) throw new LedgerError("Account not found", 404);

  const delta = input.type === "CREDIT" ? input.amountCents : -input.amountCents;
  if (input.type === "DEBIT" && account.balance < input.amountCents) {
    throw new LedgerError("Insufficient funds in the selected account");
  }
  const balanceAfter = account.balance + delta;

  await tx.account.update({
    where: { id: input.accountId },
    data: { balance: balanceAfter },
  });

  return tx.transaction.create({
    data: {
      accountId: input.accountId,
      type: input.type,
      category: input.category as never,
      amount: input.amountCents,
      balanceAfter,
      description: input.description,
      reference: makeReference(),
      status: input.status ?? "COMPLETED",
    },
  });
}

/** Standard amortized monthly payment, rounded to whole cents. */
export function monthlyPaymentCents(amountCents: number, aprBps: number, termMonths: number): number {
  const r = aprBps / 10_000 / 12;
  if (r === 0) return Math.round(amountCents / termMonths);
  const payment = (amountCents * r) / (1 - Math.pow(1 + r, -termMonths));
  return Math.round(payment);
}
