import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { CATEGORY_KEYS, CATEGORY_META } from "@/lib/constants";
import { fmtUSD, fmtDateTime, maskAccount } from "@/lib/money";
import { Card, CardHeader, Input, Select, Button, Badge, EmptyState } from "@/components/ui";
import { NewTransactionButton, ExportCsvButton } from "@/components/admin-txn-actions";

type SP = { [k: string]: string | string[] | undefined };

function one(sp: SP, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

const PAGE_SIZE = 25;

export default async function AdminTransactionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  const sp = await searchParams;

  const q = one(sp, "q").trim();
  const type = one(sp, "type");
  const category = one(sp, "category");
  const page = Math.max(1, Number(one(sp, "page")) || 1);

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

  const [txns, count, creditsAgg, debitsAgg] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1,
      include: {
        account: {
          select: {
            type: true,
            accountNumber: true,
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
      },
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.aggregate({ where: { ...where, type: "CREDIT" }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { ...where, type: "DEBIT" }, _sum: { amount: true } }),
  ]);

  const hasNext = txns.length > PAGE_SIZE;
  const items = txns.slice(0, PAGE_SIZE);

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (type) params.set("type", type);

  const buildHref = (p: number) => {
    const pp = new URLSearchParams(params);
    if (p > 1) pp.set("page", String(p));
    return `/admin/transactions?${pp.toString()}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Global ledger</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Every transaction across every customer — post credits/debits on any account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportCsvButton query={params.toString()} />
          <NewTransactionButton />
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Entries</p>
          <p className="mt-0.5 font-display text-xl font-bold">{count.toLocaleString("en-US")}</p>
        </Card>
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Total credits</p>
          <p className="mt-0.5 font-display text-xl font-bold text-success">{fmtUSD(creditsAgg._sum.amount ?? 0)}</p>
        </Card>
        <Card className="px-4 py-3.5">
          <p className="text-[11px] uppercase tracking-wide text-muted">Total debits</p>
          <p className="mt-0.5 font-display text-xl font-bold">{fmtUSD(debitsAgg._sum.amount ?? 0)}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <form method="get" action="/admin/transactions" className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input name="q" defaultValue={q} placeholder="Search description, reference or customer email…" className="pl-9" />
          </div>
          <Select name="category" defaultValue={category} aria-label="Category">
            <option value="">All categories</option>
            {CATEGORY_KEYS.map((c) => (
              <option key={c} value={c}>{CATEGORY_META[c].label}</option>
            ))}
          </Select>
          <Select name="type" defaultValue={type} aria-label="Type">
            <option value="">All types</option>
            <option value="CREDIT">Credits</option>
            <option value="DEBIT">Debits</option>
          </Select>
          <Button type="submit">Apply</Button>
        </form>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader title="Ledger entries" subtitle={`Page ${page} · newest first`} />
        {items.length === 0 ? (
          <EmptyState icon={<Search className="h-5 w-5" />} title="No entries match" body="Adjust the filters and try again." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border text-left text-[10.5px] uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Posted</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 text-right font-semibold">Balance after</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {items.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-surface-2/50">
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{fmtDateTime(t.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-text">
                        {t.account.user.firstName} {t.account.user.lastName}
                      </span>
                      <span className="block text-[11px] text-muted">{t.account.user.email}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <Badge tone="gray">{t.account.type === "CHECKING" ? "CHK" : "SAV"} {maskAccount(t.account.accountNumber)}</Badge>
                    </td>
                    <td className="max-w-[220px] px-4 py-2.5">
                      <span className="block truncate font-medium text-text">{t.description}</span>
                      <span className="text-[11px] text-muted">{CATEGORY_META[t.category]?.label ?? t.category}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted">{t.reference}</td>
                    <td className={`whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums ${t.type === "CREDIT" ? "text-success" : "text-text"}`}>
                      {t.type === "CREDIT" ? "+" : "−"}{fmtUSD(t.amount).replace("-", "")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-muted">{fmtUSD(t.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
