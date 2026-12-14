import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireActiveUser } from "@/lib/api";
import { LOAN_MIN_CENTS, LOAN_MAX_CENTS } from "@/lib/constants";

type Body = { amountCents?: number; termMonths?: number; purpose?: string };

export async function POST(req: Request) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const amountCents = body?.amountCents;
  const termMonths = Number(body?.termMonths);
  const purpose = (body?.purpose ?? "").trim().slice(0, 300);

  if (!amountCents || amountCents < LOAN_MIN_CENTS || amountCents > LOAN_MAX_CENTS) {
    return fail("Loan amounts run from $1,000 to $50,000.");
  }
  if (![12, 24, 36, 48].includes(termMonths)) {
    return fail("Choose a term of 12, 24, 36 or 48 months.");
  }
  if (purpose.length < 10) {
    return fail("Tell us a bit more about the purpose of the loan.");
  }

  const pending = await prisma.loan.findFirst({ where: { userId: user.id, status: "PENDING" } });
  if (pending) {
    return fail("You already have an application under review.");
  }

  if (user.kycStatus !== "VERIFIED") {
    return fail("Identity verification is required before applying. Contact support to verify.");
  }

  const loan = await prisma.loan.create({
    data: {
      userId: user.id,
      amount: amountCents,
      termMonths,
      purpose,
      status: "PENDING",
    },
  });

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "LOAN",
      title: "Loan application received",
      body: `Your $${(amountCents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })} application for ${termMonths} months is under review.`,
    },
  });

  return ok({ ok: true, loanId: loan.id });
}
