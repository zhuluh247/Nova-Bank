import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { BRAND } from "@/lib/constants";
import { fmtUSD, maskAccount, monthKey, monthLabel } from "@/lib/money";
import { Card, Select, Button, Badge } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

type SP = { [k: string]: string | string[] | undefined };

function one(sp: SP, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

export const metadata = { title: "Statements — Nova Bank" };

export default async function StatementsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const accounts = await prisma.account.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  const allTxns = await prisma.transaction.findMany({
    where: { account: { userId: user.id } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });

  const months = Array.from(new Set(allTxns.map((t) => monthKey(t.createdAt)))).sort().reverse();
  const month = months.includes(one(sp, "month")) ? one(sp, "month") : (months[0] ?? monthKey(new Date()));
  const account = accounts.find((a) => a.id === one(sp, "account")) ?? accounts[0];

  const [y, m] = month.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);

  const [monthTxns, openingTxn] = await Promise.all([
    prisma.transaction.findMany({
      where: { accountId: account.id, createdAt: { gte: start, lt: end } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.findFirst({
      where: { accountId: account.id, createdAt: { lt: start } },
      orderBy: { createdAt: "desc" },
      select: { balanceAfter: true },
    }),
  ]);

  const opening = openingTxn?.balanceAfter ?? 0;
  const credits = monthTxns.filter((t) => t.type === "CREDIT").reduce((s, t) => s + t.amount, 0);
  const debits = monthTxns.filter((t) => t.type === "DEBIT").reduce((s, t) => s + t.amount, 0);
  const closing = opening + credits - debits;

  const fmtRowDate = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    ", " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Statements</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Monthly statements per account — print or save as PDF for your records.
          </p>
        </div>
        <PrintButton />
      </div>

      {/* Controls */}
      <Card className="print-hide p-4">
        <form method="get" action="/dashboard/statements" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Select name="account" defaultValue={account?.id ?? ""} aria-label="Account">
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"} {maskAccount(a.accountNumber)}
              </option>
            ))}
          </Select>
          <Select name="month" defaultValue={month} aria-label="Month">
            {(months.length ? months : [monthKey(new Date())]).map((mk) => (
              <option key={mk} value={mk}>
                {monthLabel(mk)}
              </option>
            ))}
          </Select>
          <Button type="submit">Load statement</Button>
        </form>
      </Card>

      {/* Statement */}
      <Card className="print-area relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
                <rect width="64" height="64" rx="16" fill="#0B1220" />
                <circle cx="32" cy="32" r="9" fill="#06B6D4" />
                <ellipse cx="32" cy="32" rx="19" ry="8.5" fill="none" stroke="#7C3AED" strokeWidth="3" transform="rotate(-24 32 32)" />
                <circle cx="47" cy="24" r="3.4" fill="#22D3EE" />
              </svg>
              <div>
                <p className="font-display text-[15px] font-bold text-text">Nova Bank</p>
                <p className="text-[11px] text-muted">Monthly account statement</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-[14px] font-semibold text-text">{monthLabel(month)}</p>
            <p className="text-[12px] text-muted">
              {account?.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"} ·{" "}
              {maskAccount(account?.accountNumber ?? "")}
            </p>
            <p className="text-[11px] text-muted">Routing {BRAND.routingNumber}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-border sm:grid-cols-4 sm:divide-x">
          {[
            ["Opening balance", fmtUSD(opening)],
            ["Total money in", fmtUSD(credits)],
            ["Total money out", fmtUSD(debits)],
            ["Closing balance", fmtUSD(closing)],
          ].map(([label, value], i) => (
            <div key={label} className="px-5 py-4">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">{label}</p>
              <p className={`mt-1 font-display text-[16px] font-bold tabular-nums ${i === 1 ? "text-success" : i === 2 ? "text-danger" : "text-text"}`}>
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-border">
          {monthTxns.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">
              No transactions posted to this account in {monthLabel(month)}.
            </p>
          ) : (
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-border text-left text-[10.5px] uppercase tracking-wide text-muted">
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Description</th>
                  <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Reference</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Debit</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Credit</th>
                  <th className="hidden px-4 py-2.5 text-right font-semibold sm:table-cell">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {monthTxns.map((t) => (
                  <tr key={t.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{fmtRowDate(t.createdAt)}</td>
                    <td className="px-4 py-2.5 font-medium text-text">
                      {t.description}
                      <span className="ml-2 hidden rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted sm:inline">
                        {t.category}
                      </span>
                    </td>
                    <td className="hidden px-4 py-2.5 font-mono text-[11px] text-muted sm:table-cell">{t.reference}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-danger">{t.type === "DEBIT" ? fmtUSD(t.amount) : ""}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-success">{t.type === "CREDIT" ? fmtUSD(t.amount) : ""}</td>
                    <td className="hidden px-4 py-2.5 text-right tabular-nums text-muted sm:table-cell">{fmtUSD(t.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4">
          <Badge tone="cyan">Member FDIC</Badge>
          <p className="max-w-lg text-[10.5px] leading-relaxed text-muted">
            Statement reflects simulated activity in the Nova Bank demonstration environment.
            Questions? Contact support at {BRAND.supportEmail} or {BRAND.supportPhone}.
          </p>
        </div>
      </Card>
    </div>
  );
}
