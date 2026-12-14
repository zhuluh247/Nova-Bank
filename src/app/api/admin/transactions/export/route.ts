import { prisma } from "@/lib/prisma";
import { fail, requireAdmin } from "@/lib/api";
import { CATEGORY_KEYS, CATEGORY_META } from "@/lib/constants";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const type = url.searchParams.get("type") ?? "";
  const category = url.searchParams.get("category") ?? "";

  const where = {
    ...(type === "CREDIT" || type === "DEBIT" ? { type: type as "CREDIT" | "DEBIT" } : {}),
    ...(CATEGORY_KEYS.includes(category) ? { category: category as never } : {}),
    ...(q
      ? {
          OR: [
            { description: { contains: q } },
            { reference: { contains: q.toUpperCase() } },
            { account: { user: { email: { contains: q.toLowerCase() } } } },
          ],
        }
      : {}),
  };

  const txns = await prisma.transaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: {
      account: {
        select: {
          type: true,
          accountNumber: true,
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      },
    },
  });

  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = [
    ["date", "customer", "email", "account", "type", "category", "description", "reference", "amount_usd", "balance_after_usd", "status"].join(","),
    ...txns.map((t) =>
      [
        t.createdAt.toISOString(),
        esc(`${t.account.user.firstName} ${t.account.user.lastName}`),
        esc(t.account.user.email),
        `${t.account.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccountSafe(t.account.accountNumber)}`,
        t.type,
        CATEGORY_META[t.category]?.label ?? t.category,
        esc(t.description),
        t.reference,
        (t.amount / 100).toFixed(2),
        (t.balanceAfter / 100).toFixed(2),
        t.status,
      ].join(",")
    ),
  ];

  return new Response(rows.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nova-ledger-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

function maskAccountSafe(accountNumber: string): string {
  return `••••${accountNumber.slice(-4)}`;
}
