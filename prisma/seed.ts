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

// Donald Beckham — target balances (cents). Checking + Savings = $1,300,000.00
const CHK_TARGET = 450_000_00; // $450,000.00
const SAV_TARGET = 850_000_00; // $850,000.00
const CHK_OPENING = 9_500_000; // $95,000.00 opening deposit in Jan 2019

const USER_CREATED = new Date(2018, 11, 20, 14, 3); // member since Dec 2018
const ACCOUNT_OPENED = new Date(2019, 0, 1, 7, 30);

// ---------- deterministic RNG (stable across runs) ----------
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(0x4e6f7661); // "Nova"
const rand = (min: number, max: number) => min + rng() * (max - min);
const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
const jitter = (base: number, pct = 0.1) => base * (1 + (rng() * 2 - 1) * pct);

// ---------- date helpers ----------
const now = new Date();
/** A date in a given year/month, clamped to day <= 28 and always in the past. */
function at(year: number, month1to12: number, day: number, hour = 10, minute = 0): Date {
  const dt = new Date(year, month1to12 - 1, Math.min(day, 28), hour, minute);
  const latest = new Date(now.getTime() - 8 * 3_600_000);
  if (dt > latest) {
    return new Date(latest.getTime() - Math.floor(rng() * 6 * 86_400_000) - 3_600_000);
  }
  return dt;
}
/** A date N whole days ago. */
function daysAgo(n: number, hour = 12, minute = 0): Date {
  const dt = new Date(now.getTime() - n * 86_400_000);
  dt.setHours(hour, minute, 0, 0);
  return dt;
}

// ---------- ledger helpers ----------
let refCounter = 0;
function makeReference(): string {
  refCounter += 1;
  const rand6 = Array.from({ length: 6 }, () =>
    "0123456789ABCDEFGHJKMNPQRSTUVWXYZ".charAt(Math.floor(Math.random() * 32))
  ).join("");
  return `NOVA-${Date.now().toString(36).toUpperCase()}${rand6}${refCounter}`;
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

/** Luhn-complete 16-digit card number. */
function cardNumber(prefix: "4" | "5"): string {
  let base = prefix;
  for (let i = 0; i < 14; i++) base += Math.floor(rng() * 10);
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(base[i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return base + ((10 - (sum % 10)) % 10);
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
  for (const email of ["demo@novabank.com", "ava@novabank.com", "alex@novabank.com", "sam@novabank.com"]) {
    if (await purgeUserByEmail(email)) removed.push(email);
  }
  console.log(
    removed.length ? `Removed legacy users: ${removed.join(", ")}` : "No legacy users to remove."
  );

  // ---- 3. Donald Beckham ----
  const existing = await prisma.user.findUnique({
    where: { email: CUSTOMER_EMAIL },
    include: { accounts: true },
  });
  if (existing) {
    const total = existing.accounts.reduce((s, a) => s + a.balance, 0);
    const stale = existing.createdAt.getTime() > USER_CREATED.getTime() + 90 * 86_400_000;
    if (total === CHK_TARGET + SAV_TARGET && !stale) {
      console.log("Customer account already up to date — skipping ledger generation.");
      return;
    }
    console.log(
      `Existing customer record is out of date (total ${total}, createdAt ${existing.createdAt.toISOString()}) — recreating with full history.`
    );
    await purgeUserByEmail(CUSTOMER_EMAIL);
  }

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
      createdAt: USER_CREATED,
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
        createdAt: ACCOUNT_OPENED,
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
        createdAt: ACCOUNT_OPENED,
      },
    })
  ).id;

  // ---- Ledger plan (Jan 2019 → Dec 2026) ----
  const D: TxnInput[] = [];
  const bal = new Map<string, number>([
    [chk, 0],
    [sav, 0],
  ]);

  function push(
    accountId: string,
    type: "CREDIT" | "DEBIT",
    category: string,
    amount: number,
    description: string,
    createdAt: Date
  ) {
    const amountCents = Math.round(amount * 100);
    D.push({ accountId, type, category, amountCents, description, createdAt });
    bal.set(accountId, (bal.get(accountId) ?? 0) + (type === "CREDIT" ? amountCents : -amountCents));
  }
  const cur = (accountId: string) => bal.get(accountId) ?? 0;

  const payrollMonthly = (y: number, m: number): { amount: number; employer: string } => {
    if (y === 2019) return { amount: 6800, employer: "Halcyon Ventures — Payroll" };
    if (y === 2020) return { amount: 7200, employer: "Halcyon Ventures — Payroll" };
    if (y === 2021)
      return m <= 6
        ? { amount: 8800, employer: "Halcyon Ventures — Payroll" }
        : { amount: 9400, employer: "Beckham Capital Group — Payroll" };
    if (y === 2022) return { amount: 10800, employer: "Beckham Capital Group — Payroll" };
    if (y === 2023) return { amount: 12600, employer: "Beckham Capital Group — Payroll" };
    if (y === 2024) return { amount: 14400, employer: "Beckham Capital Group — Payroll" };
    if (y === 2025) return { amount: 16500, employer: "Beckham Capital Group — Payroll" };
    return { amount: 18750, employer: "Beckham Capital Group — Payroll" };
  };
  const mortgageFor = (y: number) => (y <= 2020 ? 2450 : y <= 2023 ? 3950 : 4850);
  const ccFor = (y: number) => ({ 2019: 760, 2020: 900, 2021: 1150, 2022: 1500, 2023: 1750, 2024: 2100, 2025: 2500, 2026: 2850 }[y] ?? 900);

  const lifestylePool = (y: number): Array<{ cat: string; d: string; min: number; max: number }> => {
    const pool: Array<{ cat: string; d: string; min: number; max: number }> = [
      { cat: "GROCERIES", d: pick(["Heinen's Fine Foods", "Costco Wholesale", "Trader Joe's", "Giant Eagle"]), min: 88, max: 320 },
      { cat: "GROCERIES", d: pick(["Heinen's Fine Foods", "Costco Wholesale", "Giant Eagle"]), min: 110, max: 340 },
      { cat: "DINING", d: "Starbucks — Reserve", min: 9.45, max: 16.8 },
      { cat: "DINING", d: "Chipotle", min: 11.2, max: 19.6 },
      { cat: "SHOPPING", d: "Amazon.com", min: 42, max: 265 },
      { cat: "SHOPPING", d: "Home Depot", min: 58, max: 340 },
      { cat: "TRANSPORT", d: "Shell", min: 44, max: 112 },
      { cat: "HEALTH", d: "CVS Pharmacy", min: 18.4, max: 92 },
    ];
    if (y >= 2020) pool.push({ cat: "DINING", d: "DoorDash", min: 32, max: 96 });
    if (y >= 2021) {
      pool.push({ cat: "HEALTH", d: "Life Time Fitness — Membership", min: 185, max: 249 });
      pool.push({ cat: "SHOPPING", d: "Nordstrom", min: 118, max: 480 });
    }
    if (y >= 2022) pool.push({ cat: "DINING", d: "Fleming's Prime Steakhouse", min: 168, max: 262 });
    if (y >= 2020) pool.push({ cat: "TRANSPORT", d: "Uber", min: 22, max: 74 });
    return pool;
  };

  const utilityPool = (y: number): Array<{ d: string; min: number; max: number }> => [
    { d: "Cleveland Illuminating Co. — Electricity", min: 118, max: 255 },
    { d: "Dominion Energy — Natural gas", min: 62, max: 158 },
    { d: y < 2023 ? "AT&T Internet" : "Spectrum Internet", min: 79.99, max: 89.99 },
    { d: "Verizon Wireless", min: y < 2022 ? 145.2 : 185.4, max: y < 2022 ? 156.8 : 185.4 },
    { d: "Progressive — Auto insurance", min: y < 2022 ? 168.4 : 246.5, max: y < 2022 ? 174.9 : 246.5 },
    { d: "State Farm — Homeowners insurance", min: y < 2023 ? 122.6 : 173.2, max: y < 2023 ? 128.4 : 173.2 },
  ];

  // Opening deposit — Jan 2019 (before the first payroll)
  push(chk, "CREDIT", "DEPOSIT", CHK_OPENING / 100, "Opening deposit — funds transferred from First National Bank", at(2019, 1, 1, 8, 0));

  for (let y = 2019; y <= 2026; y++) {
    const lastMonth = y === 2026 ? 11 : 12; // December 2026 is generated separately
    for (let m = 1; m <= lastMonth; m++) {
      // Payroll
      const pay = payrollMonthly(y, m);
      if (y >= 2025) {
        push(chk, "CREDIT", "PAYROLL", pay.amount / 2, pay.employer, at(y, m, 1, 9, 30));
        push(chk, "CREDIT", "PAYROLL", pay.amount / 2, pay.employer, at(y, m, 15, 9, 30));
      } else {
        push(chk, "CREDIT", "PAYROLL", pay.amount, pay.employer, at(y, m, 1, 9, 30));
      }

      // Mortgage
      push(chk, "DEBIT", "BILLS", mortgageFor(y), "First Federal Home Loans — Mortgage", at(y, m, 3, 8));

      // Auto lease (Mercedes-Benz GLE 450, Mar 2021 → Feb 2026)
      const leaseActive = (y > 2021 || (y === 2021 && m >= 3)) && (y < 2026 || (y === 2026 && m <= 2));
      if (leaseActive && rng() < 0.8) {
        push(chk, "DEBIT", "BILLS", 1290, "Mercedes-Benz Financial — GLE 450 lease payment", at(y, m, 5, 8, 30));
      }

      // Utilities (sampled)
      if (rng() < 0.15) {
        const u = pick(utilityPool(y));
        push(chk, "DEBIT", "BILLS", Number(jitter(rand(u.min, u.max)).toFixed(2)), u.d, at(y, m, 6 + Math.floor(rng() * 5), 7, 15 + Math.floor(rng() * 40)));
      }

      // Credit card payment (sampled)
      if (rng() < 0.1) {
        push(chk, "DEBIT", "BILLS", Number(jitter(ccFor(y), 0.18).toFixed(2)), "Chase Sapphire — Credit card payment", at(y, m, 12, 8));
      }

      // Lifestyle (sampled)
      const pool = lifestylePool(y);
      if (rng() < 0.16) {
        const item = pick(pool);
        push(chk, "DEBIT", item.cat, Number(rand(item.min, item.max).toFixed(2)), item.d, at(y, m, 13 + Math.floor(rng() * 13), 9 + Math.floor(rng() * 10), Math.floor(rng() * 59)));
      }
      if (y >= 2023 && rng() < 0.25) {
        const item = pick(pool);
        push(chk, "DEBIT", item.cat, Number(rand(item.min, item.max).toFixed(2)), item.d, at(y, m, 14 + Math.floor(rng() * 12), 12 + Math.floor(rng() * 9), Math.floor(rng() * 59)));
      }

      // Automatic transfer to savings (every 6th month)
      if (m % 6 === 1) {
        const tAmount = y <= 2020 ? 2000 : y <= 2022 ? 4000 : y <= 2024 ? 6500 : 9500;
        push(chk, "DEBIT", "TRANSFER", tAmount, "Transfer to Savings ••2573", at(y, m, 6, 6, 15));
        push(sav, "CREDIT", "TRANSFER", tAmount, "Transfer from Checking ••7120", at(y, m, 6, 6, 16));
      }

      // Savings interest — monthly from 2025, quarterly before
      const savBalance = cur(sav);
      if (savBalance > 500_00) {
        if (y >= 2026) {
          push(sav, "CREDIT", "INTEREST", Number(((savBalance * 0.044) / 12 / 100).toFixed(2)), "Interest payment", at(y, m, 28, 6));
        } else if (m % 3 === 0) {
          push(sav, "CREDIT", "INTEREST", Number(((savBalance * 0.044) / 4 / 100).toFixed(2)), "Interest payment", at(y, m, 28, 6));
        }
      }
    }
  }

  // ---- Special items across the years ----
  // Inbound wires — checking
  push(chk, "CREDIT", "WIRE", 45000, "Wire transfer from Halcyon Ventures — Consulting engagement", at(2019, 6, 12, 11, 40));
  push(chk, "CREDIT", "WIRE", 120000, "Wire transfer from Continental Logistics — Invoice 1188", at(2020, 8, 14, 14, 20));
  push(chk, "CREDIT", "WIRE", 85000, "Wire transfer from Meridian Global Trading LLC — Contract 44", at(2021, 5, 20, 10, 55));
  push(chk, "CREDIT", "WIRE", 150000, "Wire transfer from Halcyon Ventures — Capital return", at(2022, 6, 9, 11, 5));
  push(chk, "CREDIT", "WIRE", 95000, "Wire transfer from Continental Logistics — Invoice 2214", at(2023, 9, 18, 11, 40));
  push(chk, "CREDIT", "WIRE", 90000, "Wire transfer from Riverside Holdings LLC — Settlement", at(2025, 3, 11, 10, 15));
  // Inbound wires — savings
  push(sav, "CREDIT", "WIRE", 385000, "Wire transfer from Buckeye Title Agency — 812 Detroit Avenue sale proceeds", at(2023, 4, 7, 13, 25));
  push(sav, "CREDIT", "WIRE", 130000, "Wire transfer from Meridian Capital — Brokerage redemption", at(2024, 10, 15, 10, 55));
  push(sav, "CREDIT", "WIRE", 150000, "Wire transfer from Meridian Capital — CD maturity", at(2026, 2, 9, 11, 20));
  // Outbound wires + fees
  push(chk, "DEBIT", "WIRE", 25000, "Wire transfer to Dwight Carter — PNC Bank", at(2021, 2, 16, 15, 45));
  push(chk, "DEBIT", "BILLS", 25, "Wire transfer fee", at(2021, 2, 16, 15, 46));
  push(chk, "DEBIT", "WIRE", 90000, "Wire transfer to Meridian Global Trading LLC — Chase Bank", at(2023, 11, 14, 14, 20));
  push(chk, "DEBIT", "BILLS", 25, "Wire transfer fee", at(2023, 11, 14, 14, 21));
  push(chk, "DEBIT", "WIRE", 130000, "Wire transfer to Riverside Holdings LLC — Wells Fargo", at(2025, 9, 22, 16, 10));
  push(chk, "DEBIT", "BILLS", 25, "Wire transfer fee", at(2025, 9, 22, 16, 11));
  // Quarterly brokerage contributions
  for (let y = 2022; y <= 2026; y++) {
    const quarters = y === 2026 ? [3, 6, 9] : [3, 6, 9, 12];
    const amt = y <= 2022 ? 15000 : y === 2023 ? 20000 : y === 2024 ? 25000 : 30000;
    for (const m of quarters) {
      push(chk, "DEBIT", "WIRE", amt, `Wire transfer — Vanguard Brokerage Services (contribution ${y}Q${Math.ceil(m / 3)})`, at(y, m, 20, 10, 30));
    }
  }
  // ATM withdrawals
  for (const [y, m, amt] of [
    [2019, 8, 400], [2020, 5, 300], [2021, 10, 500], [2024, 4, 800], [2025, 11, 400],
  ] as Array<[number, number, number]>) {
    push(chk, "DEBIT", "WITHDRAWAL", amt, "ATM withdrawal — Key Bank, Fifth Ave", at(y, m, 17, 17, 30));
  }
  // Refunds
  push(chk, "CREDIT", "REFUND", 486.2, "Delta Air Lines — Trip refund", at(2020, 4, 9, 9, 10));
  push(chk, "CREDIT", "REFUND", 129.99, "Amazon.com — Order refund", at(2021, 7, 22, 8, 40));
  push(chk, "CREDIT", "REFUND", 214.36, "Costco Wholesale — Membership refund", at(2022, 10, 6, 15, 5));
  push(chk, "CREDIT", "REFUND", 86.4, "Cleveland Illuminating Co. — Billing credit", at(2024, 6, 13, 7, 50));
  push(chk, "CREDIT", "REFUND", 89.98, "Best Buy — Price match refund", at(2025, 8, 19, 12, 35));
  // Travel
  push(chk, "DEBIT", "TRAVEL", 648.4, "Delta Air Lines", at(2019, 10, 15, 16, 25));
  push(chk, "DEBIT", "TRAVEL", 1340.5, "Marriott Marquis Chicago", at(2022, 8, 12, 18, 5));
  push(chk, "DEBIT", "TRAVEL", 864.3, "American Airlines", at(2024, 11, 8, 16, 20));
  push(chk, "DEBIT", "TRAVEL", 742.6, "United Airlines", at(2025, 7, 21, 14, 45));
  // Large purchases
  push(chk, "DEBIT", "SHOPPING", 892.44, "Home Depot — Kitchen appliances", at(2020, 11, 20, 17, 10));
  push(chk, "DEBIT", "SHOPPING", 1999, 'Apple Store — MacBook Pro 14"', at(2022, 12, 16, 17, 35));
  push(chk, "DEBIT", "SHOPPING", 1199, "Apple Store — iPhone 16 Pro", at(2025, 1, 14, 18, 5));

  // ---- December 2026 (current month, kept in the past) ----
  const payDec = payrollMonthly(2026, 12);
  push(chk, "CREDIT", "PAYROLL", payDec.amount / 2, payDec.employer, daysAgo(15, 9, 30));
  push(chk, "CREDIT", "PAYROLL", payDec.amount / 2, payDec.employer, daysAgo(1, 9, 30));
  push(chk, "DEBIT", "BILLS", 4850, "First Federal Home Loans — Mortgage", daysAgo(13, 8));
  push(chk, "DEBIT", "BILLS", 89.99, "Spectrum Internet", daysAgo(9, 7, 55));
  push(chk, "DEBIT", "BILLS", 232.15, "Cleveland Illuminating Co. — Electricity", daysAgo(8, 7, 45));
  push(chk, "DEBIT", "BILLS", 185.4, "Verizon Wireless", daysAgo(6, 7, 15));
  push(chk, "DEBIT", "TRANSFER", 9500, "Transfer to Savings ••2573", daysAgo(11, 6, 15));
  push(sav, "CREDIT", "TRANSFER", 9500, "Transfer from Checking ••7120", daysAgo(11, 6, 16));
  push(sav, "CREDIT", "INTEREST", Number(((cur(sav) * 0.044) / 12 / 100).toFixed(2)), "Interest payment", daysAgo(2, 6));
  push(chk, "DEBIT", "GROCERIES", 187.64, "Heinen's Fine Foods", daysAgo(4, 18, 20));
  push(chk, "DEBIT", "DINING", 11.45, "Starbucks — Reserve", daysAgo(3, 8, 12));
  push(chk, "DEBIT", "DINING", 78.24, "DoorDash", daysAgo(2, 19, 5));
  push(chk, "DEBIT", "SHOPPING", 92.37, "Amazon.com", daysAgo(5, 13, 5));

  // ---- Balance the accounts so they land exactly on target ----
  const chkAdj = CHK_TARGET - netCents(D.filter((t) => t.accountId === chk));
  const savAdj = SAV_TARGET - netCents(D.filter((t) => t.accountId === sav));
  const adjDesc = (cents: number) =>
    cents > 0
      ? "Wire transfer from Meridian Capital — Brokerage redemption"
      : "Wire transfer — Vanguard Brokerage Services (contribution)";
  if (chkAdj !== 0) {
    console.log(`[seed] checking adjustment: $${(Math.abs(chkAdj) / 100).toLocaleString("en-US")}`);
    push(chk, chkAdj > 0 ? "CREDIT" : "DEBIT", "WIRE", Math.abs(chkAdj) / 100, adjDesc(chkAdj), daysAgo(18, 11, 25));
  }
  if (savAdj !== 0) {
    console.log(`[seed] savings adjustment: $${(Math.abs(savAdj) / 100).toLocaleString("en-US")}`);
    push(sav, savAdj > 0 ? "CREDIT" : "DEBIT", "WIRE", Math.abs(savAdj) / 100, adjDesc(savAdj), daysAgo(17, 11, 40));
  }

  console.log(`[seed] transaction history: ${D.length} entries (2019 → 2026)`);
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
  console.log(
    `Customer ready: checking $${(chkFinal.balance / 100).toLocaleString("en-US")} · savings $${(savFinal.balance / 100).toLocaleString("en-US")} · total $${((chkFinal.balance + savFinal.balance) / 100).toLocaleString("en-US")}`
  );

  // ---- Cards ----
  const debitNumber = cardNumber("4");
  const creditNumber = cardNumber("5");
  await prisma.card.createMany({
    data: [
      {
        userId: donald.id,
        accountId: chk,
        number: debitNumber,
        last4: debitNumber.slice(-4),
        brand: "VISA",
        holder: "DONALD BECKHAM",
        expMonth: 8,
        expYear: 2027,
        cvv: "418",
        status: "ACTIVE",
        dailyLimit: 500_000, // $5,000.00
        createdAt: at(2019, 2, 10, 10, 0),
      },
      {
        userId: donald.id,
        accountId: chk,
        number: creditNumber,
        last4: creditNumber.slice(-4),
        brand: "MASTERCARD",
        holder: "DONALD BECKHAM",
        expMonth: 5,
        expYear: 2029,
        cvv: "736",
        status: "ACTIVE",
        dailyLimit: 1_000_000, // $10,000.00
        createdAt: at(2024, 2, 10, 11, 30),
      },
    ],
  });

  // ---- Loans ----
  await prisma.loan.createMany({
    data: [
      {
        userId: donald.id,
        amount: 58_500_00, // $58,500.00
        termMonths: 60,
        purpose: "Auto lease — Mercedes-Benz GLE 450",
        status: "APPROVED",
        aprBps: 640,
        monthlyPayment: 129_000, // $1,290.00
        decidedAt: at(2021, 3, 8, 9, 40),
        decidedByName: `${admin.firstName} ${admin.lastName}`,
        createdAt: at(2021, 3, 5, 15, 22),
      },
      {
        userId: donald.id,
        amount: 80_000_00, // $80,000.00
        termMonths: 120,
        purpose: "Boat purchase — Sea Ray Sundancer 320",
        status: "DECLINED",
        decidedAt: at(2023, 5, 19, 10, 5),
        decidedByName: `${admin.firstName} ${admin.lastName}`,
        createdAt: at(2023, 5, 16, 11, 48),
      },
    ],
  });

  // ---- Notifications (2019 → 2026) ----
  await prisma.notification.createMany({
    data: [
      { userId: donald.id, type: "ACCOUNT", title: "Welcome to Nova Bank", body: "Your Everyday Checking account ••7120 is open and ready to use. Routing number 084106768.", read: true, createdAt: at(2019, 1, 1, 9, 30) },
      { userId: donald.id, type: "CARD", title: "Your Visa debit card is on the way", body: `Your Nova Bank Visa debit card ending ${debitNumber.slice(-4)} was mailed to 1849 Lorain Avenue, Cleveland, OH. It arrives in 5-7 business days.`, read: true, createdAt: at(2019, 2, 10, 10, 5) },
      { userId: donald.id, type: "ACCOUNT", title: "Identity verified", body: "Your identity has been verified — wires, loans and additional cards are now available to you.", read: true, createdAt: at(2019, 3, 2, 11, 15) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $45,000.00", body: "From Halcyon Ventures — Consulting engagement. Deposited to Everyday Checking ••7120.", read: true, createdAt: at(2019, 6, 12, 11, 45) },
      { userId: donald.id, type: "SYSTEM", title: "Your statement is ready", body: "Your December 2019 statement is available under Statements.", read: true, createdAt: at(2020, 1, 3, 8, 0) },
      { userId: donald.id, type: "TRANSACTION", title: "Refund posted — $486.20", body: "Delta Air Lines trip refund credited to Everyday Checking ••7120.", read: true, createdAt: at(2020, 4, 9, 9, 15) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $120,000.00", body: "From Continental Logistics — Invoice 1188. Deposited to Everyday Checking ••7120.", read: true, createdAt: at(2020, 8, 14, 14, 25) },
      { userId: donald.id, type: "LOAN", title: "Application approved — $58,500.00", body: "Your auto lease (Mercedes-Benz GLE 450) was approved at 6.40% APR over 60 months. Monthly payment $1,290.00.", read: true, createdAt: at(2021, 3, 8, 9, 45) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $85,000.00", body: "From Meridian Global Trading LLC — Contract 44. Deposited to Everyday Checking ••7120.", read: true, createdAt: at(2021, 5, 20, 11, 0) },
      { userId: donald.id, type: "SYSTEM", title: "New device signed in", body: "Nova was signed in from a new device near Cleveland, OH. If this wasn't you, change your password and contact support.", read: true, createdAt: at(2021, 11, 8, 19, 42) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $150,000.00", body: "From Halcyon Ventures — Capital return. Deposited to Everyday Checking ••7120.", read: true, createdAt: at(2022, 6, 9, 11, 10) },
      { userId: donald.id, type: "SYSTEM", title: "Security tip of the month", body: "Nova will never ask for your full card number or one-time code by phone, email or text. When in doubt, freeze your card and contact us.", read: true, createdAt: at(2022, 12, 28, 9, 0) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $385,000.00", body: "From Buckeye Title Agency — 812 Detroit Avenue sale proceeds. Deposited to High-Yield Savings ••2573.", read: true, createdAt: at(2023, 4, 7, 13, 30) },
      { userId: donald.id, type: "LOAN", title: "Application declined", body: "We're unable to approve your boat loan application at this time. You're welcome to apply again.", read: true, createdAt: at(2023, 5, 19, 10, 6) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer sent — $90,000.00", body: "To Meridian Global Trading LLC at Chase Bank. Reference NOVA-2023-114. Funds left Everyday Checking ••7120.", read: true, createdAt: at(2023, 11, 14, 14, 25) },
      { userId: donald.id, type: "CARD", title: "New card issued", body: `Your Nova Bank World Elite Mastercard ending ${creditNumber.slice(-4)} is ready with a $10,000.00 daily limit.`, read: true, createdAt: at(2024, 2, 10, 11, 35) },
      { userId: donald.id, type: "ACCOUNT", title: "Savings rate increased", body: "Your High-Yield Savings APY increased to 4.40%. Interest posts monthly going forward.", read: true, createdAt: at(2024, 6, 3, 8, 30) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $130,000.00", body: "From Meridian Capital — Brokerage redemption. Deposited to High-Yield Savings ••2573.", read: true, createdAt: at(2024, 10, 15, 11, 0) },
      { userId: donald.id, type: "TRANSACTION", title: "Final lease payment posted", body: "Your Mercedes-Benz Financial GLE 450 lease is paid in full. Title paperwork will arrive by mail.", read: true, createdAt: at(2026, 2, 5, 8, 35) },
      { userId: donald.id, type: "TRANSACTION", title: "Wire transfer received — $90,000.00", body: "From Riverside Holdings LLC — Settlement. Deposited to Everyday Checking ••7120.", read: true, createdAt: at(2025, 3, 11, 10, 20) },
      { userId: donald.id, type: "SYSTEM", title: "New device signed in", body: "Nova was signed in from a new device near Chicago, IL. If this wasn't you, change your password and contact support.", read: true, createdAt: at(2025, 7, 22, 21, 18) },
      { userId: donald.id, type: "ACCOUNT", title: "Your statement is ready", body: "Your January 2026 statement is available under Statements.", read: true, createdAt: at(2026, 2, 2, 8, 0) },
      { userId: donald.id, type: "SYSTEM", title: "Password changed successfully", body: "Your Nova Bank password was updated on December 3, 2026. Contact support if you didn't make this change.", read: false, createdAt: at(2026, 12, 3, 16, 12) },
      { userId: donald.id, type: "SYSTEM", title: "Security tip of the month", body: "Enable account alerts to get notified the moment money moves. Manage alerts anytime under Profile.", read: false, createdAt: daysAgo(4, 9, 0) },
      { userId: donald.id, type: "ACCOUNT", title: "Wire received — funds available", body: "An inbound wire posted to your Everyday Checking ••7120 this morning. See Transactions for details.", read: false, createdAt: daysAgo(1, 8, 45) },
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
  console.log(
    `Logins → customer: ${CUSTOMER_EMAIL} / Donald@123 · admin: ${ADMIN_EMAIL} / Admin@2024!`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
