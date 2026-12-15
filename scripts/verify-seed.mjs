import dotenv from "dotenv";
dotenv.config({ path: ".env", override: true });
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const donald = await prisma.user.findFirst({ where: { lastName: "Beckham" } });
if (!donald) {
  console.log("NO DONALD FOUND");
  process.exit(1);
}
console.log("user:", donald.email, "| createdAt:", donald.createdAt.toISOString().slice(0, 10));

const accounts = await prisma.account.findMany({ where: { userId: donald.id } });
for (const a of accounts) {
  const agg = await prisma.transaction.aggregate({
    where: { accountId: a.id },
    _count: true,
    _min: { balanceAfter: true, createdAt: true },
    _max: { createdAt: true },
  });
  console.log(
    `${a.type} ${a.accountNumber} balance=$${(a.balance / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })} | txns=${agg._count} | opened=${a.createdAt.toISOString().slice(0, 10)} | first=${agg._min.createdAt?.toISOString().slice(0, 10)} last=${agg._max.createdAt?.toISOString().slice(0, 10)} | minBal=$${((agg._min.balanceAfter ?? 0) / 100).toLocaleString("en-US")}`
  );
}

const total = accounts.reduce((s, a) => s + a.balance, 0);
console.log("TOTAL:", `$${(total / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`);

const byCat = await prisma.transaction.groupBy({
  by: ["category"],
  _count: true,
  where: { account: { userId: donald.id } },
  orderBy: { _count: { category: "desc" } },
});
console.log("categories:", byCat.map((c) => `${c.category}:${c._count}`).join(" "));

const [notif, unread, cards, loans] = await Promise.all([
  prisma.notification.count({ where: { userId: donald.id } }),
  prisma.notification.count({ where: { userId: donald.id, read: false } }),
  prisma.card.count({ where: { userId: donald.id } }),
  prisma.loan.findMany({ where: { userId: donald.id }, select: { status: true, amount: true, purpose: true } }),
]);
console.log(`notifications=${notif} (unread=${unread}) cards=${cards} loans=`, loans.map((l) => `${l.status} $${l.amount / 100}`).join(", "));

const users = await prisma.user.findMany({ select: { email: true, role: true, createdAt: true } });
console.log("all users:", users.map((u) => `${u.email}(${u.role},${u.createdAt.toISOString().slice(0, 10)})`).join(" "));

await prisma.$disconnect();
