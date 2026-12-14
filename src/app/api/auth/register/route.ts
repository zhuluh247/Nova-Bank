import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, safe } from "@/lib/api";
import { setOtpPending } from "@/lib/session";
import { generateUniqueAccountNumber } from "@/lib/ledger";
import { WELCOME_BONUS_CENTS, BRAND } from "@/lib/constants";
import { postTransaction } from "@/lib/ledger";

type Body = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
};

async function handler(req: Request): Promise<Response> {
  const body = await readJson<Body>(req);
  if (!body) return fail("Invalid request");

  const firstName = (body.firstName ?? "").trim();
  const lastName = (body.lastName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const phone = (body.phone ?? "").trim() || null;
  const password = body.password ?? "";

  if (firstName.length < 1 || lastName.length < 1) return fail("Please provide your full name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email address.");
  if (password.length < 8) return fail("Password must be at least 8 characters.");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return fail("An account with that email already exists. Try signing in.");

  const hashed = await bcrypt.hash(password, 10);

  // Check this isn't the first user (first user should use seed admin, but be safe)
  const userCount = await prisma.user.count();

  const user = await prisma.user.create({
    data: {
      email,
      password: hashed,
      firstName,
      lastName,
      phone,
      role: userCount === 0 ? "ADMIN" : "USER",
      kycStatus: "PENDING",
    },
  });

  const routing = BRAND.routingNumber;
  const checkingNumber = await generateUniqueAccountNumber("40");
  const savingsNumber = await generateUniqueAccountNumber("60");

  await prisma.$transaction(async (tx) => {
    const checking = await tx.account.create({
      data: { userId: user.id, type: "CHECKING", accountNumber: checkingNumber, routingNumber: routing, balance: 0 },
    });
    await tx.account.create({
      data: { userId: user.id, type: "SAVINGS", accountNumber: savingsNumber, routingNumber: routing, balance: 0 },
    });
    if (WELCOME_BONUS_CENTS > 0) {
      await postTransaction(tx, {
        accountId: checking.id,
        type: "CREDIT",
        amountCents: WELCOME_BONUS_CENTS,
        category: "DEPOSIT",
        description: "Welcome bonus — thanks for joining Nova Bank",
      });
    }
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        type: "ACCOUNT",
        title: "Welcome to Nova Bank",
        body: `Your accounts are open and your $${(WELCOME_BONUS_CENTS / 100).toFixed(2)} welcome bonus has landed in checking. Explore your dashboard to get started.`,
      },
      {
        userId: user.id,
        type: "SYSTEM",
        title: "Two-step verification is on",
        body: "Every sign-in is protected by a 6-digit verification code. Keep your password strong and never share codes.",
      },
    ],
  });

  await setOtpPending(user.id);
  return ok({ ok: true });
}

export async function POST(req: Request) {
  return safe(() => handler(req));
}
