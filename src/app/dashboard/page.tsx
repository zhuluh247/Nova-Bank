import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Banknote, FileText, LayoutDashboard, Send, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { BRAND } from "@/lib/constants";
import { fmtUSD, maskAccount, monthKey } from "@/lib/money";
import { CountUp } from "@/components/count-up";
import { Card, CardHeader, Badge, Button } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import { TxnList } from "@/components/txn";
import { MonthlyBars } from "@/components/charts";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const accounts = await prisma.account.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  const total = accounts.reduce((s, a) => s + a.balance, 0);
  const checking = accounts.find((a) => a.type === "CHECKING");
  const savings = accounts.find((a) => a.type === "SAVINGS");

  const recentTxns = await prisma.transaction.findMany({
    where: { account: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 7,
    include: { account: { select: { type: true } } },
  });

  // month activity (this vs last month) for delta chips
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [incomeAgg, spendAgg, incomePrev, spendPrev] = await Promise.all([
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { account: { userId: user.id }, type: "CREDIT", createdAt: { gte: monthStart } },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { account: { userId: user.id }, type: "DEBIT", createdAt: { gte: monthStart } },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: {
        account: { userId: user.id },
        type: "CREDIT",
        createdAt: { gte: lastMonthStart, lt: monthStart },
      },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: {
        account: { userId: user.id },
        type: "DEBIT",
        createdAt: { gte: lastMonthStart, lt: monthStart },
      },
    }),
  ]);

  const monthIncome = incomeAgg._sum.amount ?? 0;
  const monthSpend = spendAgg._sum.amount ?? 0;
  const prevIncome = incomePrev._sum.amount ?? 0;
  const prevSpend = spendPrev._sum.amount ?? 0;
  const incomeDelta = prevIncome > 0 ? Math.round(((monthIncome - prevIncome) / prevIncome) * 100) : null;
  const spendDelta = prevSpend > 0 ? Math.round(((monthSpend - prevSpend) / prevSpend) * 100) : null;

  // mini chart: last 6 months income vs spend
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const txns = await prisma.transaction.findMany({
    where: { account: { userId: user.id }, createdAt: { gte: sixMonthsAgo } },
    select: { type: true, amount: true, createdAt: true },
  });
  const series: { month: string; income: number; spend: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    series.push({ month: d.toLocaleDateString("en-US", { month: "short" }), income: 0, spend: 0 });
  }
  for (const t of txns) {
    const idx = (now.getFullYear() - t.createdAt.getFullYear()) * 12 + (now.getMonth() - t.createdAt.getMonth());
    const slot = series[5 - Math.max(0, Math.min(5, idx))];
    if (!slot) continue;
    if (t.type === "CREDIT") slot.income += t.amount;
    else slot.spend += t.amount;
  }

  const accountLabel = (accountId: string) => {
    const acc = accounts.find((a) => a.id === accountId);
    return acc ? `${acc.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(acc.accountNumber)}` : undefined;
  };

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            {greeting()}, {user.firstName}
          </h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <Badge tone="cyan" className="gap-1.5">
          <Banknote className="h-3.5 w-3.5" /> Member FDIC
        </Badge>
      </div>

      {/* Balance hero + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-brand p-6 text-white shadow-pop lg:col-span-2">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-black/10 blur-2xl" />
          <p className="relative text-[12px] font-semibold uppercase tracking-[0.16em] text-white/70">
            Total balance · all accounts
          </p>
          <p className="relative mt-2 font-display text-[40px] font-bold leading-none tracking-tight sm:text-[46px]">
            <CountUp cents={total} />
          </p>
          <div className="relative mt-6 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center gap-1.5 text-[11.5px] text-white/70">
                <TrendingUp className="h-3.5 w-3.5" /> Income this month
              </p>
              <p className="mt-1 font-display text-[17px] font-bold">{fmtUSD(monthIncome)}</p>
              {incomeDelta !== null && (
                <p className="text-[11px] text-white/70">
                  {incomeDelta >= 0 ? "▲" : "▼"} {Math.abs(incomeDelta)}% vs last month
                </p>
              )}
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center gap-1.5 text-[11.5px] text-white/70">
                <TrendingDown className="h-3.5 w-3.5" /> Spending this month
              </p>
              <p className="mt-1 font-display text-[17px] font-bold">{fmtUSD(monthSpend)}</p>
              {spendDelta !== null && (
                <p className="text-[11px] text-white/70">
                  {spendDelta <= 0 ? "▼" : "▲"} {Math.abs(spendDelta)}% vs last month
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {[
            { href: "/dashboard/transfer", label: "Send money", body: "Instant P2P by email", icon: Send },
            { href: "/dashboard/statements", label: "Statements", body: "Print or save monthly", icon: FileText },
            { href: "/dashboard/insights", label: "Insights", body: "Where money went", icon: LayoutDashboard },
          ].map((qa) => (
            <Link
              key={qa.href}
              href={qa.href}
              className="group flex flex-1 items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-pop"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-brand-soft text-accent">
                <qa.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-text">{qa.label}</p>
                <p className="truncate text-[12px] text-muted">{qa.body}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </div>

      {/* Accounts */}
      <div className="grid gap-4 md:grid-cols-2">
        {[checking, savings].map((acc, idx) =>
          acc ? (
            <Card key={acc.id} className="relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-[15px] font-semibold">
                      {acc.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"}
                    </h3>
                    <Badge tone={acc.status === "ACTIVE" ? "green" : "red"}>
                      {acc.status === "ACTIVE" ? "Active" : "Frozen"}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-[12.5px] text-muted">{maskAccount(acc.accountNumber)}</p>
                </div>
                {idx === 1 && <Badge tone="violet">{BRAND.savingsApy} APY</Badge>}
              </div>
              <div className="px-5 py-5">
                <p className="font-display text-3xl font-bold tracking-tight text-text">
                  <CountUp cents={acc.balance} />
                </p>
                <p className="mt-1 text-[12px] text-muted">Available balance</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <span>Routing {acc.routingNumber}</span>
                  <CopyButton value={acc.routingNumber} label="Copy" />
                  <span className="mx-1 h-3 w-px bg-border" />
                  <span>Account {maskAccount(acc.accountNumber)}</span>
                  <CopyButton value={acc.accountNumber} label="Copy" />
                </div>
              </div>
            </Card>
          ) : null
        )}
      </div>

      {/* Direct deposit + mini chart */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Direct deposit" subtitle="Share these details with your employer's payroll team." />
          <div className="space-y-3 px-5 py-5">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-2/50 px-4 py-3">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted">Routing number</p>
                <p className="font-mono text-[15px] font-semibold text-text">{BRAND.routingNumber}</p>
              </div>
              <CopyButton value={BRAND.routingNumber} label="Copy" />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-2/50 px-4 py-3">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted">Account number (checking)</p>
                <p className="font-mono text-[15px] font-semibold text-text">
                  {checking?.accountNumber ?? "—"}
                </p>
              </div>
              {checking && <CopyButton value={checking.accountNumber} label="Copy" />}
            </div>
            <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
              <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Funds arrive up to two days early with early direct deposit. Demo data — routing number is fictional.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Income vs spending"
            subtitle="Last 6 months across your accounts"
            action={
              <Link href="/dashboard/insights">
                <Button variant="secondary" size="sm">Full insights</Button>
              </Link>
            }
          />
          <div className="px-3 py-4">
            <MonthlyBars data={series} />
          </div>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader
          title="Recent activity"
          subtitle="Your latest posted transactions"
          action={
            <Link href="/dashboard/transactions">
              <Button variant="secondary" size="sm">View all</Button>
            </Link>
          }
        />
        <TxnList
          txns={recentTxns.map((t) => ({ ...t, accountId: t.accountId, createdAt: t.createdAt }))}
          accountLabels={Object.fromEntries(accounts.map((a) => [a.id, `${a.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(a.accountNumber)}`]))}
        />
      </Card>
    </div>
  );
}
