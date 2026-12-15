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
const ADMIN_EMAIL = "admin@novabank.com";
const CUSTOMER_EMAIL = "hillgina74@gmail.com";

// Target balances (cents)
const CHK_TARGET = 450_000_00; // $450,000.00
const SAV_TARGET = 700_000_00; // $700,000.00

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
      if (balance < 0) {
        throw new Error(`Running balance went negative (${balance}) for account ${accountId} at "${t.description}"`);
      }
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

function netCents(arr: TxnInput[]): number {
  return arr.reduce((sum, t) => sum + (t.type === "CREDIT" ? t.amountCents : -t.amountCents), 0);
}

/** Deletes a user and every related record (schema has no cascade). */
async function purgeUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return false;
  const ids = [user.id];
  await prisma.transaction.deleteMany({ where: { account: { userId: { in: ids } } } });
  await prisma.card.deleteMany({ where: { userId: { in: ids } } });
  await prisma.loan.deleteMany({ where: { userId: { in: ids } } });
  await prisma.notification.deleteMany({ where: { userId: { in: ids } } });
  await prisma.transfer.deleteMany({
    where: { OR: [{ fromUserId: { in: ids } }, { toUserId: { in: ids } }] },
  });
  await prisma.supportMessage.deleteMany({ where: { userId: { in: ids } } });
  await prisma.account.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.delete({ where: { id: user.id } });
  return true;
}

// ---------- seed ----------

async function main() {
  // ---- 1. Ensure the admin account ----
  const admin =
    (await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } })) ??
    (await prisma.user.create({
      data: {
        email: ADMIN_EMAIL,
        password: await bcrypt.hash("Admin@2024!", 10),
        firstName: "Nova",
        lastName: "Operations",
        role: "ADMIN",
        kycStatus: "VERIFIED",
      },
    }));

  // ---- 2. Remove legacy seeded users and all of their data ----
  const removed: string[] = [];
  for (const email of ["demo@novabank.com", "alex@novabank.com", "sam@novabank.com"]) {
    if (await purgeUserByEmail(email)) removed.push(email);
  }
  console.log(
    removed.length ? `Removed legacy users: ${removed.join(", ")}` : "No legacy users to remove."
  );

  // ---- 3. Ensure Donald Beckham ----
  const existing = await prisma.user.findUnique({ where: { email: CUSTOMER_EMAIL } });
  if (existing) {
    console.log("Customer account already exists — skipping ledger generation.");
  } else {
    const donald = await prisma.user.create({
      data: {
        email: CUSTOMER_EMAIL,
        password: await bcrypt.hash("Donald@123", 10),
        firstName: "Donald",
        lastName: "Beckham",
        phone: "+1 (216) 262-4001",
        street: "1849 Lorain Avenue",
        city: "Cleveland",
        state: "OH",
        zip: "44102",
        kycStatus: "VERIFIED",
        role: "USER",
        status: "ACTIVE",
      },
    });

    const chk = (
      await prisma.account.create({
        data: {
          userId: donald.id,
          type: "CHECKING",
          accountNumber: "4093347120",
          routingNumber: ROUTING,
          balance: 0,
        },
      })
    ).id;
    const sav = (
      await prisma.account.create({
        data: {
          userId: donald.id,
          type: "SAVINGS",
          accountNumber: "6081492573",
          routingNumber: ROUTING,
          balance: 0,
        },
      })
    ).id;

    // ---- Ledger plan (posted in chronological order) ----
    const D: TxnInput[] = [];

    for (let m = 5; m >= 1; m--) {
      // Income
      push(D, chk, "CREDIT", "PAYROLL", 32500, "Beckham Capital Group — Payroll", d(m, 1, 9, 30));
      push(D, chk, "CREDIT", "PAYROLL", 32500, "Beckham Capital Group — Payroll", d(m, 15, 9, 30));

      // Recurring bills
      push(D, chk, "DEBIT", "BILLS", 4850, "First Federal Home Loans — Mortgage", d(m, 3, 8));
      push(D, chk, "DEBIT", "BILLS", 1290, "Mercedes-Benz Financial — Lease payment", d(m, 5, 8, 30));
      push(D, chk, "DEBIT", "BILLS", 216.44 + m * 9.7, "Cleveland Illuminating Co. — Electricity", d(m, 8, 7, 45));
      push(D, chk, "DEBIT", "BILLS", 96.12 + m * 4.4, "Dominion Energy — Natural gas", d(m, 9, 7, 50));
      push(D, chk, "DEBIT", "BILLS", 185.4, "Verizon Wireless", d(m, 7, 7, 15));
      push(D, chk, "DEBIT", "BILLS", 89.99, "Spectrum Internet", d(m, 10, 7, 55));
      push(D, chk, "DEBIT", "BILLS", 246.5, "Progressive — Auto insurance", d(m, 7, 6, 30));
      push(D, chk, "DEBIT", "BILLS", 173.2, "State Farm — Homeowners insurance", d(m, 9, 6, 35));
      push(D, chk, "DEBIT", "BILLS", 2418.66 + m * 118.42, "Chase Sapphire — Credit card payment", d(m, 12, 8));
      push(D, chk, "DEBIT", "BILLS", 9.99, "iCloud+ 2TB Storage", d(m, 6, 6, 5));
      push(D, chk, "DEBIT", "BILLS", 17, "The New York Times — Digital", d(m, 8, 6, 10));

      // Subscriptions & lifestyle
      push(D, chk, "DEBIT", "HEALTH", 249, "Life Time Fitness — Membership", d(m, 2, 6, 10));
      push(D, chk, "DEBIT", "ENTERTAINMENT", 24.99, "Netflix Premium", d(m, 4, 6));
      push(D, chk, "DEBIT", "ENTERTAINMENT", 13.99, "Spotify Premium Duo", d(m, 11, 6));
      push(D, chk, "DEBIT", "SHOPPING", 118.34 + m * 23.85, "Amazon.com", d(m, 13, 13, 5));

      // Groceries
      push(D, chk, "DEBIT", "GROCERIES", 214.86, "Heinen's Fine Foods", d(m, 4, 18, 20));
      push(D, chk, "DEBIT", "GROCERIES", 178.42, "Heinen's Fine Foods", d(m, 14, 17, 40));
      push(D, chk, "DEBIT", "GROCERIES", 96.38, "Trader Joe's", d(m, 21, 16, 55));
      push(D, chk, "DEBIT", "GROCERIES", 311.72, "Costco Wholesale", d(m, 17, 18, 25));

      // Dining
      push(D, chk, "DEBIT", "DINING", 11.45, "Starbucks — Reserve", d(m, 6, 8, 12));
      push(D, chk, "DEBIT", "DINING", 248.6, "Fleming's Prime Steakhouse", d(m, 16, 20, 15));
      push(D, chk, "DEBIT", "DINING", 63.85, "DoorDash", d(m, 19, 19, 5));
      push(D, chk, "DEBIT", "DINING", 186.2, "Red, the Steakhouse", d(m, 23, 20, 45));

      // Transport & health
      push(D, chk, "DEBIT", "TRANSPORT", 96.32, "Shell", d(m, 12, 17, 55));
      push(D, chk, "DEBIT", "TRANSPORT", 34.18, "Uber", d(m, 15, 9, 20));
      push(D, chk, "DEBIT", "TRANSPORT", 45, "LAZ Parking — Downtown", d(m, 20, 9, 5));
      push(D, chk, "DEBIT", "HEALTH", 48.16, "CVS Pharmacy", d(m, 22, 15, 10));

      // Savings interest
      const interest = [2584.62, 2612.87, 2641.33, 2668.94, 2697.58][m - 1];
      push(D, sav, "CREDIT", "INTEREST", interest, "Interest payment", d(m, 28, 6));
    }

    // Special items
    // 5 months back
    push(D, chk, "DEBIT", "TRANSFER", 50000, "Transfer to Savings ••2573", d(5, 6, 6, 15));
    push(D, sav, "CREDIT", "TRANSFER", 50000, "Transfer from Checking ••3740", d(5, 6, 6, 16));
    // 4 months back
    push(D, chk, "DEBIT", "WIRE", 85000, "Wire transfer to Meridian Global Trading LLC — Chase Bank", d(4, 10, 14, 20));
    push(D, chk, "DEBIT", "WITHDRAWAL", 1500, "ATM withdrawal — Key Bank, Fifth Ave", d(4, 18, 17, 30));
    // 3 months back
    push(D, chk, "CREDIT", "DEPOSIT", 45000, "Consulting retainer — Halcyon Ventures", d(3, 2, 11, 5));
    push(D, chk, "DEBIT", "TRANSFER", 70000, "Transfer to Savings ••2573", d(3, 7, 6, 15));
    push(D, sav, "CREDIT", "TRANSFER", 70000, "Transfer from Checking ••3740", d(3, 7, 6, 16));
    push(D, chk, "CREDIT", "WIRE", 120000, "Wire transfer from Continental Logistics — Invoice 2214", d(3, 14, 11, 40));
    push(D, chk, "DEBIT", "TRAVEL", 1486.2, "Delta Air Lines", d(3, 20, 11, 25));
    push(D, chk, "DEBIT", "TRAVEL", 2340.5, "Marriott Marquis Chicago", d(3, 21, 14, 5));
    // 2 months back
    push(D, chk, "CREDIT", "WIRE", 95000, "Wire transfer from Halcyon Ventures — Capital return", d(2, 5, 10, 55));
    push(D, chk, "DEBIT", "SHOPPING", 2499, "Apple Store — MacBook Pro 16\"", d(2, 12, 17, 35));
    push(D, chk, "DEBIT", "WITHDRAWAL", 800, "ATM withdrawal — Key Bank, Fifth Ave", d(2, 22, 18, 10));
    // 1 month back
    push(D, chk, "DEBIT", "TRANSFER", 60000, "Transfer to Savings ••2573", d(1, 6, 6, 15));
    push(D, sav, "CREDIT", "TRANSFER", 60000, "Transfer from Checking ••3740", d(1, 6, 6, 16));
    push(D, chk, "DEBIT", "WIRE", 25000, "Wire transfer to Dwight Carter — PNC Bank", d(1, 18, 15, 45));
    push(D, chk, "DEBIT", "TRAVEL", 864.3, "American Airlines", d(1, 10, 16, 20));
    push(D, chk, "DEBIT", "SHOPPING", 486.72, "Nordstrom", d(1, 24, 19, 10));

    // Current month
    push(D, chk, "CREDIT", "PAYROLL", 32500, "Beckham Capital Group — Payroll", daysAgo(14, 9, 30));
    push(D, chk, "CREDIT", "PAYROLL", 32500, "Beckham Capital Group — Payroll", daysAgo(1, 9, 30));
    push(D, chk, "DEBIT", "BILLS", 4850, "First Federal Home Loans — Mortgage", daysAgo(10, 8));
    push(D, chk, "DEBIT", "BILLS", 232.15, "Cleveland Illuminating Co. — Electricity", daysAgo(8, 7, 45));
    push(D, chk, "DEBIT", "BILLS", 104.36, "Dominion Energy — Natural gas", daysAgo(7, 7, 50));
    push(D, chk, "DEBIT", "BILLS", 185.4, "Verizon Wireless", daysAgo(6, 7, 15));
    push(D, chk, "DEBIT", "BILLS", 89.99, "Spectrum Internet", daysAgo(9, 7, 55));
    push(D, chk, "DEBIT", "BILLS", 246.5, "Progressive — Auto insurance", daysAgo(6, 6, 30));
    push(D, chk, "DEBIT", "BILLS", 17, "The New York Times — Digital", daysAgo(8, 6, 10));
    push(D, chk, "DEBIT", "BILLS", 2968.14, "Chase Sapphire — Credit card payment", daysAgo(5, 8));
    push(D, chk, "DEBIT", "SHOPPING", 92.37, "Amazon.com", daysAgo(4, 13, 5));
    push(D, chk, "DEBIT", "GROCERIES", 187.64, "Heinen's Fine Foods", daysAgo(4, 18, 20));
    push(D, chk, "DEBIT", "DINING", 11.45, "Starbucks — Reserve", daysAgo(3, 8, 12));
    push(D, chk, "DEBIT", "DINING", 78.24, "DoorDash", daysAgo(2, 19, 5));
    push(D, chk, "DEBIT", "TRANSPORT", 41.18, "Uber", daysAgo(3, 9, 20));
    push(D, chk, "DEBIT", "TRANSFER", 25000, "Transfer to Savings ••2573", daysAgo(9, 6, 15));
    push(D, sav, "CREDIT", "TRANSFER", 25000, "Transfer from Checking ••3740", daysAgo(9, 6, 16));
    push(D, sav, "CREDIT", "INTEREST", 2712.49, "Interest payment", daysAgo(2, 6));

    // Open the accounts at whatever starting balance lands them exactly on target.
    const chkOpening = CHK_TARGET - netCents(D.filter((t) => t.accountId === chk));
    const savOpening = SAV_TARGET - netCents(D.filter((t) => t.accountId === sav));
    await prisma.account.update({ where: { id: chk }, data: { balance: chkOpening } });
    await prisma.account.update({ where: { id: sav }, data: { balance: savOpening } });

    await postLedger(D);

    const [chkFinal, savFinal] = await Promise.all([
      prisma.account.findUniqueOrThrow({ where: { id: chk } }),
      prisma.account.findUniqueOrThrow({ where: { id: sav } }),
    ]);
    if (chkFinal.balance !== CHK_TARGET || savFinal.balance !== SAV_TARGET) {
      throw new Error(
        `Balance mismatch: checking=${chkFinal.balance} (want ${CHK_TARGET}), savings=${savFinal.balance} (want ${SAV_TARGET})`
      );
    }

    // ---- Notifications ----
    await prisma.notification.createMany({
      data: [
        {
          userId: donald.id,
          type: "ACCOUNT",
          title: "Welcome to Nova Bank",
          body: "Your Everyday Checking and High-Yield Savings accounts are open and ready to use.",
          read: true,
          createdAt: d(5, 1, 9),
        },
        {
          userId: donald.id,
          type: "ACCOUNT",
          title: "Identity verified",
          body: "Your identity has been verified — loans and additional cards are now available to you.",
          read: true,
          createdAt: d(4, 6, 10),
        },
        {
          userId: donald.id,
          type: "TRANSACTION",
          title: "Wire transfer sent — $85,000.00",
          body: "To Meridian Global Trading LLC at Chase Bank. Funds left your Everyday Checking.",
          read: true,
          createdAt: d(4, 10, 14, 25),
        },
        {
          userId: donald.id,
          type: "TRANSACTION",
          title: "Wire transfer received — $120,000.00",
          body: "From Continental Logistics — Invoice 2214. Deposited to Everyday Checking.",
          read: true,
          createdAt: d(3, 14, 11, 45),
        },
        {
          userId: donald.id,
          type: "TRANSACTION",
          title: "Wire transfer received — $95,000.00",
          body: "From Halcyon Ventures — Capital return. Deposited to Everyday Checking.",
          read: true,
          createdAt: d(2, 5, 11),
        },
        {
          userId: donald.id,
          type: "SYSTEM",
          title: "Security tip of the month",
          body: "Nova will never ask for your full card number or one-time code by phone, email or text. When in doubt, freeze your card and contact us.",
          read: false,
          createdAt: daysAgo(2, 9),
        },
      ],
    });

    console.log(
      `Customer ready: checking $${(chkFinal.balance / 100).toLocaleString("en-US")} · savings $${(savFinal.balance / 100).toLocaleString("en-US")}`
    );
  }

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
  console.log(
    `Logins → customer: ${CUSTOMER_EMAIL} / Donald@123 · admin: ${ADMIN_EMAIL} / Admin@2024!`
  );
  void admin;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
