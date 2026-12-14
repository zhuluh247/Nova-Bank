import "dotenv/config";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url).pathname, override: true });

import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL missing — check .env");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const ROUTING = "084106768";

// ---------- helpers ----------

const now = new Date();
/** A date N months back, on `day` (<=28) at `hour`h. */
function d(monthsBack: number, day: number, hour = 10, minute = 0): Date {
  return new Date(now.getFullYear(), now.getMonth() - monthsBack, day, hour, minute);
}
/** A date N whole days ago. */
function daysAgo(n: number, hour = 12, minute = 0): Date {
  const dt = new Date(now.getTime() - n * 86_400_000);
  dt.setHours(hour, minute, 0, 0);
  return dt;
}

let refCounter = 0;
function makeReference(): string {
  refCounter += 1;
  const rand = Array.from({ length: 6 }, () =>
    "0123456789ABCDEFGHJKMNPQRSTUVWXYZ".charAt(Math.floor(Math.random() * 32))
  ).join("");
  return `NOVA-${Date.now().toString(36).toUpperCase()}${rand}${refCounter}`;
}

type TxnInput = {
  accountId: string;
  type: "CREDIT" | "DEBIT";
  category: string;
  amountCents: number;
  description: string;
  createdAt: Date;
};

/** Creates transactions with consistent running balances and updates account balances. */
async function postLedger(txns: TxnInput[]) {
  const byAccount = new Map<string, TxnInput[]>();
  for (const t of txns) {
    const list = byAccount.get(t.accountId) ?? [];
    list.push(t);
    byAccount.set(t.accountId, list);
  }
  for (const [accountId, list] of byAccount) {
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const account = await prisma.account.findUniqueOrThrow({ where: { id: accountId } });
    let balance = account.balance;
    for (const t of list) {
      balance += t.type === "CREDIT" ? t.amountCents : -t.amountCents;
      await prisma.transaction.create({
        data: {
          accountId,
          type: t.type,
          category: t.category as never,
          amount: t.amountCents,
          balanceAfter: balance,
          description: t.description,
          reference: makeReference(),
          status: "COMPLETED",
          createdAt: t.createdAt,
        },
      });
    }
    await prisma.account.update({ where: { id: accountId }, data: { balance } });
  }
}

function push(
  arr: TxnInput[],
  accountId: string,
  type: "CREDIT" | "DEBIT",
  category: string,
  amount: number,
  description: string,
  createdAt: Date
) {
  arr.push({
    accountId,
    type,
    category,
    amountCents: Math.round(amount * 100),
    description,
    createdAt,
  });
}

// ---------- seed ----------

async function main() {
  const existingAdmin = await prisma.user.findUnique({ where: { email: "admin@novabank.com" } });
  if (existingAdmin) {
    console.log("Database already seeded — skipping. (Run `npm run db:reset` to re-seed.)");
    return;
  }

  console.log("Seeding Nova Bank demo data...");

  const adminHash = await bcrypt.hash("Admin@2024!", 10);
  const demoHash = await bcrypt.hash("Demo@2024!", 10);

  // ---- Admin ----
  const admin = await prisma.user.create({
    data: {
      email: "admin@novabank.com",
      password: adminHash,
      firstName: "Nova",
      lastName: "Operations",
      role: "ADMIN",
      kycStatus: "VERIFIED",
    },
  });

  // ---- Users ----
  const ava = await prisma.user.create({
    data: {
      email: "demo@novabank.com",
      password: demoHash,
      firstName: "Ava",
      lastName: "Thompson",
      phone: "(212) 555-0148",
      street: "482 Maple Avenue, Apt 5B",
      city: "Brooklyn",
      state: "NY",
      zip: "11215",
      kycStatus: "VERIFIED",
    },
  });

  const alex = await prisma.user.create({
    data: {
      email: "alex@novabank.com",
      password: demoHash,
      firstName: "Alex",
      lastName: "Morgan",
      phone: "(415) 555-0192",
      street: "1901 Market Street",
      city: "San Francisco",
      state: "CA",
      zip: "94103",
      kycStatus: "VERIFIED",
    },
  });

  const sam = await prisma.user.create({
    data: {
      email: "sam@novabank.com",
      password: demoHash,
      firstName: "Sam",
      lastName: "Rivera",
      phone: "(305) 555-0177",
      street: "77 Palm Court",
      city: "Miami",
      state: "FL",
      zip: "33139",
      kycStatus: "PENDING",
    },
  });

  // ---- Accounts ----
  const avaChk = (
    await prisma.account.create({
      data: { userId: ava.id, type: "CHECKING", accountNumber: "4090218458", routingNumber: ROUTING },
    })
  ).id;
  const avaSav = (
    await prisma.account.create({
      data: { userId: ava.id, type: "SAVINGS", accountNumber: "6041733925", routingNumber: ROUTING },
    })
  ).id;
  const alexChk = (
    await prisma.account.create({
      data: { userId: alex.id, type: "CHECKING", accountNumber: "4018372946", routingNumber: ROUTING },
    })
  ).id;
  const alexSav = (
    await prisma.account.create({
      data: { userId: alex.id, type: "SAVINGS", accountNumber: "6029581037", routingNumber: ROUTING },
    })
  ).id;
  const samChk = (
    await prisma.account.create({
      data: { userId: sam.id, type: "CHECKING", accountNumber: "4075539108", routingNumber: ROUTING },
    })
  ).id;

  // ---- Ava's ledger (rich, 5 months) ----
  const A: TxnInput[] = [];
  push(A, avaChk, "CREDIT", "DEPOSIT", 6000, "Initial deposit — account opening", d(4, 1, 9));
  push(A, avaSav, "CREDIT", "DEPOSIT", 10000, "Initial deposit — savings opening", d(4, 1, 9, 5));

  for (let m = 4; m >= 1; m--) {
    push(A, avaChk, "CREDIT", "PAYROLL", 4250, "ACME Corp — Payroll", d(m, 1, 9, 30));
    push(A, avaChk, "CREDIT", "PAYROLL", 4250, "ACME Corp — Payroll", d(m, 15, 9, 30));
    push(A, avaChk, "DEBIT", "BILLS", 1850, "Sunset Ridge Apartments — Rent", d(m, 3, 8));
    push(A, avaChk, "DEBIT", "BILLS", 121.45 + m * 8.1, "ConEdison — Electricity", d(m, 8, 7, 45));
    push(A, avaChk, "DEBIT", "BILLS", 59.99, "Spectrum Internet", d(m, 10, 7, 50));
    push(A, avaChk, "DEBIT", "GROCERIES", 86.42, "Whole Foods Market", d(m, 5, 18, 20));
    push(A, avaChk, "DEBIT", "GROCERIES", 54.2, "Trader Joe's", d(m, 12, 17, 5));
    push(A, avaChk, "DEBIT", "GROCERIES", 97.35, "Whole Foods Market", d(m, 19, 18, 40));
    push(A, avaChk, "DEBIT", "GROCERIES", 61.73, "Kroger", d(m, 26, 16, 15));
    push(A, avaChk, "DEBIT", "DINING", 6.45, "Starbucks — Reserve", d(m, 6, 8, 12));
    push(A, avaChk, "DEBIT", "DINING", 12.8, "Chipotle", d(m, 9, 12, 30));
    push(A, avaChk, "DEBIT", "DINING", 18.5, "Joe's Pizza", d(m, 14, 19, 45));
    push(A, avaChk, "DEBIT", "DINING", 6.45, "Starbucks — Reserve", d(m, 21, 8, 9));
    push(A, avaChk, "DEBIT", "TRANSPORT", 18.32, "Uber", d(m, 7, 9, 20));
    push(A, avaChk, "DEBIT", "TRANSPORT", 48.25, "Shell", d(m, 17, 17, 55));
    push(A, avaChk, "DEBIT", "ENTERTAINMENT", 15.99, "Netflix", d(m, 4, 6));
    push(A, avaChk, "DEBIT", "ENTERTAINMENT", 11.99, "Spotify Premium", d(m, 11, 6));
    push(A, avaChk, "DEBIT", "SHOPPING", 23.99 + m * 11.11, "Amazon", d(m, 13, 13, 5));
    push(A, avaChk, "DEBIT", "HEALTH", 24.99, "Planet Fitness", d(m, 2, 6, 30));
    push(A, avaChk, "DEBIT", "HEALTH", 22.4, "CVS Pharmacy", d(m, 22, 15, 10));
    push(A, avaChk, "DEBIT", "TRANSFER", 500, "Transfer to Savings ••3925", d(m, 5, 6, 15));
    push(A, avaSav, "CREDIT", "TRANSFER", 500, "Transfer from Checking ••8458", d(m, 5, 6, 16));
    push(A, avaSav, "CREDIT", "INTEREST", 39.12 + m * 1.87, "Interest payment", d(m, 28, 6));
    if (m === 3) {
      push(A, avaChk, "DEBIT", "TRAVEL", 342.6, "Delta Air Lines", d(m, 9, 11, 25));
      push(A, avaChk, "DEBIT", "SHOPPING", 1299, "Apple Store", d(m, 24, 17, 35));
    }
    if (m === 1) {
      push(A, avaChk, "DEBIT", "TRAVEL", 486.2, "Marriott Hotels", d(m, 6, 14, 5));
      push(A, avaChk, "CREDIT", "REFUND", 129.34, "Delta Air Lines — Fare refund", d(m, 18, 10, 40));
    }
  }

  // Current month — everything relative to today
  push(A, avaChk, "CREDIT", "PAYROLL", 4250, "ACME Corp — Payroll", daysAgo(6, 9, 30));
  push(A, avaChk, "CREDIT", "PAYROLL", 4250, "ACME Corp — Payroll", daysAgo(1, 9, 30));
  push(A, avaChk, "DEBIT", "BILLS", 1850, "Sunset Ridge Apartments — Rent", daysAgo(11, 8));
  push(A, avaChk, "DEBIT", "BILLS", 148.62, "ConEdison — Electricity", daysAgo(8, 7, 45));
  push(A, avaChk, "DEBIT", "BILLS", 59.99, "Spectrum Internet", daysAgo(9, 7, 50));
  push(A, avaChk, "DEBIT", "GROCERIES", 84.16, "Whole Foods Market", daysAgo(4, 18, 20));
  push(A, avaChk, "DEBIT", "GROCERIES", 47.88, "Trader Joe's", daysAgo(2, 17, 5));
  push(A, avaChk, "DEBIT", "DINING", 7.15, "Starbucks — Reserve", daysAgo(3, 8, 12));
  push(A, avaChk, "DEBIT", "DINING", 21.4, "The Little Olive — Dinner", daysAgo(5, 19, 50));
  push(A, avaChk, "DEBIT", "TRANSPORT", 22.17, "Uber", daysAgo(7, 9, 20));
  push(A, avaChk, "DEBIT", "ENTERTAINMENT", 15.99, "Netflix", daysAgo(10, 6));
  push(A, avaChk, "DEBIT", "SHOPPING", 64.98, "Amazon", daysAgo(6, 13, 5));
  push(A, avaChk, "DEBIT", "HEALTH", 24.99, "Planet Fitness", daysAgo(12, 6, 30));
  push(A, avaChk, "DEBIT", "TRANSFER", 500, "Transfer to Savings ••3925", daysAgo(9, 6, 15));
  push(A, avaSav, "CREDIT", "TRANSFER", 500, "Transfer from Checking ••8458", daysAgo(9, 6, 16));
  push(A, avaSav, "CREDIT", "INTEREST", 49.86, "Interest payment", daysAgo(2, 6));

  // P2P with Alex (Transfer records + paired transactions)
  const t1Date = daysAgo(16, 20, 15);
  const t2Date = daysAgo(12, 21, 5);
  push(A, avaSav, "CREDIT", "P2P", 120, "Transfer from Alex Morgan — Dinner split", t1Date);
  push(A, avaChk, "DEBIT", "P2P", 85, "Transfer to Alex Morgan — Concert tickets", t2Date);

  await postLedger(A);

  const transfer1 = await prisma.transfer.create({
    data: {
      fromUserId: alex.id,
      toUserId: ava.id,
      fromAccountId: alexChk,
      toAccountId: avaSav,
      amount: 12000,
      memo: "Dinner split",
      createdAt: t1Date,
    },
  });
  const transfer2 = await prisma.transfer.create({
    data: {
      fromUserId: ava.id,
      toUserId: alex.id,
      fromAccountId: avaChk,
      toAccountId: alexChk,
      amount: 8500,
      memo: "Concert tickets",
      createdAt: t2Date,
    },
  });

  // ---- Alex's ledger ----
  const X: TxnInput[] = [];
  push(X, alexChk, "CREDIT", "DEPOSIT", 4200, "Initial deposit — account opening", d(4, 1, 9));
  push(X, alexSav, "CREDIT", "DEPOSIT", 3000, "Initial deposit — savings opening", d(4, 1, 9, 5));
  for (let m = 4; m >= 1; m--) {
    push(X, alexChk, "CREDIT", "PAYROLL", 3180, "Brightline Studio — Payroll", d(m, 1, 9));
    push(X, alexChk, "CREDIT", "PAYROLL", 3180, "Brightline Studio — Payroll", d(m, 15, 9));
    push(X, alexChk, "DEBIT", "BILLS", 1450, "Mission Bay Lofts — Rent", d(m, 3, 8));
    push(X, alexChk, "DEBIT", "GROCERIES", 72.5, "Safeway", d(m, 7, 18));
    push(X, alexChk, "DEBIT", "GROCERIES", 44.99, "Trader Joe's", d(m, 20, 17));
    push(X, alexChk, "DEBIT", "DINING", 16.75, "Blue Bottle Coffee", d(m, 10, 8, 30));
    push(X, alexChk, "DEBIT", "TRANSPORT", 76.4, "PG&E + Muni pass", d(m, 12, 7));
    push(X, alexChk, "DEBIT", "ENTERTAINMENT", 11.99, "Spotify Premium", d(m, 11, 6));
    push(X, alexChk, "DEBIT", "TRANSFER", 200, "Transfer to Savings ••1037", d(m, 6, 6, 15));
    push(X, alexSav, "CREDIT", "TRANSFER", 200, "Transfer from Checking ••2946", d(m, 6, 6, 16));
    push(X, alexSav, "CREDIT", "INTEREST", 18.4 + m * 0.9, "Interest payment", d(m, 28, 6));
  }
  push(X, alexChk, "CREDIT", "LOAN", 2000, "Loan disbursement — 12 month term", d(2, 7, 10, 10));
  push(X, alexChk, "DEBIT", "P2P", 120, "Transfer to Ava Thompson — Dinner split", t1Date);
  push(X, alexChk, "CREDIT", "P2P", 85, "Transfer from Ava Thompson — Concert tickets", t2Date);
  push(X, alexChk, "CREDIT", "PAYROLL", 3180, "Brightline Studio — Payroll", daysAgo(6, 9));
  push(X, alexChk, "CREDIT", "PAYROLL", 3180, "Brightline Studio — Payroll", daysAgo(1, 9));
  push(X, alexChk, "DEBIT", "BILLS", 1450, "Mission Bay Lofts — Rent", daysAgo(11, 8));
  push(X, alexChk, "DEBIT", "GROCERIES", 68.32, "Safeway", daysAgo(5, 18));
  push(X, alexChk, "DEBIT", "DINING", 13.5, "Blue Bottle Coffee", daysAgo(2, 8, 30));
  await postLedger(X);

  // ---- Sam's ledger ----
  const S: TxnInput[] = [];
  push(S, samChk, "CREDIT", "DEPOSIT", 800, "Initial deposit — account opening", daysAgo(20, 9));
  push(S, samChk, "DEBIT", "GROCERIES", 45.17, "Publix", daysAgo(14, 17));
  push(S, samChk, "DEBIT", "BILLS", 120, "FPL — Electricity", daysAgo(9, 7));
  push(S, samChk, "DEBIT", "TRANSPORT", 34.9, "Shell", daysAgo(4, 16));
  await postLedger(S);

  // ---- Cards ----
  await prisma.card.create({
    data: {
      userId: ava.id,
      accountId: avaChk,
      number: "4091098427437312",
      last4: "7312",
      brand: "VISA",
      holder: "AVA THOMPSON",
      expMonth: 8,
      expYear: now.getFullYear() + 4,
      cvv: "419",
      status: "ACTIVE",
      dailyLimit: 250000,
      createdAt: d(3, 10, 12),
    },
  });
  await prisma.card.create({
    data: {
      userId: alex.id,
      accountId: alexChk,
      number: "4091098427414481",
      last4: "4481",
      brand: "VISA",
      holder: "ALEX MORGAN",
      expMonth: 11,
      expYear: now.getFullYear() + 4,
      cvv: "207",
      status: "ACTIVE",
      dailyLimit: 400000,
      createdAt: d(2, 15, 12),
    },
  });

  // ---- Loans ----
  await prisma.loan.create({
    data: {
      userId: alex.id,
      amount: 200000,
      termMonths: 12,
      purpose: "Home office equipment and a standing desk setup",
      status: "APPROVED",
      aprBps: 950,
      monthlyPayment: Math.round((200000 * (0.095 / 12)) / (1 - Math.pow(1 + 0.095 / 12, -12))),
      decidedAt: d(2, 6, 14),
      decidedByName: "Nova Operations",
      createdAt: d(2, 5, 9),
    },
  });
  await prisma.loan.create({
    data: {
      userId: sam.id,
      amount: 500000,
      termMonths: 24,
      purpose: "Debt consolidation — combining two credit cards into one lower monthly payment",
      status: "PENDING",
      createdAt: daysAgo(3, 11, 22),
    },
  });

  // ---- Notifications ----
  await prisma.notification.createMany({
    data: [
      {
        userId: ava.id,
        type: "ACCOUNT",
        title: "Welcome to Nova Bank",
        body: "Your Everyday Checking and High-Yield Savings accounts are open. A $150 welcome bonus has landed in checking.",
        read: true,
        createdAt: d(4, 1, 9),
      },
      {
        userId: ava.id,
        type: "ACCOUNT",
        title: "Identity verified",
        body: "Your identity has been verified — loans and additional cards are now available to you.",
        read: true,
        createdAt: d(3, 8, 10),
      },
      {
        userId: ava.id,
        type: "CARD",
        title: "New virtual card issued",
        body: "A Visa debit card ending 7312 was issued for your Everyday Checking with a $2,500.00 daily limit.",
        read: true,
        createdAt: d(3, 10, 12),
      },
      {
        userId: ava.id,
        type: "TRANSFER",
        title: "Received $120.00 from Alex Morgan",
        body: 'Deposited to High-Yield Savings. "Dinner split"',
        read: false,
        createdAt: t1Date,
      },
      {
        userId: ava.id,
        type: "SYSTEM",
        title: "Security tip of the month",
        body: "Nova will never ask for your full card number or one-time code by phone, email or text. When in doubt, freeze your card and contact us.",
        read: false,
        createdAt: daysAgo(2, 9),
      },
      {
        userId: alex.id,
        type: "LOAN",
        title: "Loan approved — funds deposited",
        body: "Your $2,000 loan was approved at 9.50% APR. Estimated payment: $175.04/mo for 12 months. Funds are in your checking account.",
        read: true,
        createdAt: d(2, 7, 10, 11),
      },
      {
        userId: alex.id,
        type: "TRANSFER",
        title: "Received $85.00 from Ava Thompson",
        body: 'Deposited to Everyday Checking. "Concert tickets"',
        read: false,
        createdAt: t2Date,
      },
      {
        userId: sam.id,
        type: "ACCOUNT",
        title: "Welcome to Nova Bank",
        body: "Your Everyday Checking account is open. Verify your identity to unlock cards and loans.",
        read: false,
        createdAt: daysAgo(20, 9),
      },
    ],
  });

  // ---- Support tickets ----
  await prisma.supportMessage.createMany({
    data: [
      {
        userId: sam.id,
        name: "Sam Rivera",
        email: "sam@novabank.com",
        topic: "Account & profile",
        message:
          "Hi — I moved apartments last week. How do I update my mailing address on file? Also, when can I get a card?",
        status: "OPEN",
        createdAt: daysAgo(2, 15, 42),
      },
      {
        userId: alex.id,
        name: "Alex Morgan",
        email: "alex@novabank.com",
        topic: "Transfers & payments",
        message:
          "The dinner split transfer worked perfectly. Any chance you'll add recurring transfers between my own accounts?",
        status: "RESOLVED",
        createdAt: daysAgo(9, 18, 20),
      },
    ],
  });

  // ---- Audit summary ----
  const [users, accounts, txns, cards, loans, notifications, tickets] = await Promise.all([
    prisma.user.count(),
    prisma.account.count(),
    prisma.transaction.count(),
    prisma.card.count(),
    prisma.loan.count(),
    prisma.notification.count(),
    prisma.supportMessage.count(),
  ]);
  console.log(
    `Seeded: ${users} users, ${accounts} accounts, ${txns} transactions, ${cards} cards, ${loans} loans, ${notifications} notifications, ${tickets} tickets.`
  );
  console.log("Demo logins → customer: demo@novabank.com / Demo@2024! · admin: admin@novabank.com / Admin@2024!");
  void admin;
  void transfer1;
  void transfer2;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
