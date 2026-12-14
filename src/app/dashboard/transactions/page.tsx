import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { CATEGORY_KEYS, CATEGORY_META } from "@/lib/constants";
import { fmtUSD, maskAccount } from "@/lib/money";
import { Card, CardHeader, Select, Input, Button, Badge, EmptyState } from "@/components/ui";
import { TxnList } from "@/components/txn";

type SP = { [k: string]: string | string[] | undefined };

function one(sp: SP, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

const PAGE_SIZE = 20;

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const accounts = await prisma.account.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  const accountId = one(sp, "account");
  const type = one(sp, "type");
  const category = one(sp, "category");
  const q = one(sp, "q").trim();
  const page = Math.max(1, Number(one(sp, "page")) || 1);

  const where = {
    account: { userId: user.id, ...(accountId ? { id: accountId } : {}) },
    ...(type === "CREDIT" || type === "DEBIT" ? { type: type as "CREDIT" | "DEBIT" } : {}),
    ...(CATEGORY_KEYS.includes(category) ? { category: category as never } : {}),
    ...(q ? { description: { contains: q } } : {}),
  };

  const [txns, agg] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1,
    }),
    prisma.transaction.aggregate({ where, _sum: { amount: true }, _count: true }),
  ]);

  const credits = await prisma.transaction.aggregate({
    where: { ...where, type: "CREDIT" },
    _sum: { amount: true },
  });
  const debits = await prisma.transaction.aggregate({
    where: { ...where, type: "DEBIT" },
    _sum: { amount: true },
  });

  const hasNext = txns.length > PAGE_SIZE;
  const items = txns.slice(0, PAGE_SIZE);

  const buildHref = (p: number) => {
    const params = new URLSearchParams();
    if (accountId) params.set("account", accountId);
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    return `/dashboard/transactions?${params.toString()}`;
  };

  const labelFor = (accId: string) => {
    const acc = accounts.find((a) => a.id === accId);
    return acc ? `${acc.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(acc.accountNumber)}` : undefined;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="mt-1 text-[13.5px] text-muted">Every posted credit and debit across your Nova accounts.</p>
      </div>

      {/* Summary chips */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Results</p>
          <p className="mt-0.5 font-display text-xl font-bold">{agg._count.toLocaleString("en-US")}</p>
        </Card>
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Money in</p>
          <p className="mt-0.5 font-display text-xl font-bold text-success">{fmtUSD(credits._sum.amount ?? 0)}</p>
        </Card>
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Money out</p>
          <p className="mt-0.5 font-display text-xl font-bold">{fmtUSD(debits._sum.amount ?? 0)}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <form method="get" action="/dashboard/transactions" className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input name="q" defaultValue={q} placeholder="Search descriptions…" className="pl-9" />
          </div>
          <Select name="account" defaultValue={accountId} aria-label="Account filter">
            <option value="">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.type === "CHECKING" ? "Checking" : "Savings"} {maskAccount(a.accountNumber)}
              </option>
            ))}
          </Select>
          <Select name="category" defaultValue={category} aria-label="Category filter">
            <option value="">All categories</option>
            {CATEGORY_KEYS.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </Select>
          <input type="hidden" name="type" value={type} />
          <Button type="submit" className="sm:w-auto w-full">Apply</Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-muted">Type:</span>
          {[
            { v: "", label: "All" },
            { v: "CREDIT", label: "Money in" },
            { v: "DEBIT", label: "Money out" },
          ].map((t) => {
            const params = new URLSearchParams();
            if (accountId) params.set("account", accountId);
            if (category) params.set("category", category);
            if (q) params.set("q", q);
            if (t.v) params.set("type", t.v);
            return (
              <Link
                key={t.label}
                href={`/dashboard/transactions?${params.toString()}`}
              >
                <Badge tone={type === t.v || (!type && !t.v) ? "cyan" : "gray"}>{t.label}</Badge>
              </Link>
            );
          })}
          {(q || category || accountId || type) && (
            <Link href="/dashboard/transactions" className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-muted hover:text-text">
              <X className="h-3.5 w-3.5" /> Clear filters
            </Link>
          )}
        </div>
      </Card>

      {/* List */}
      <Card>
        <CardHeader title="Activity" subtitle={`Showing page ${page}${hasNext ? ` · next ${PAGE_SIZE} available` : ""}`} />
        {items.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No transactions match"
            body="Try widening your filters or clearing the search."
          />
        ) : (
          <TxnList txns={items} showBalance accountLabels={Object.fromEntries(accounts.map((a) => [a.id, labelFor(a.id) ?? ""]))} />
        )}
        {(page > 1 || hasNext) && (
          <div className="flex items-center justify-between border-t border-border px-5 py-3.5">
            {page > 1 ? (
              <Link href={buildHref(page - 1)}>
                <Button variant="secondary" size="sm">← Previous</Button>
              </Link>
            ) : (
              <span />
            )}
            {hasNext && (
              <Link href={buildHref(page + 1)}>
                <Button variant="secondary" size="sm">Next →</Button>
              </Link>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
