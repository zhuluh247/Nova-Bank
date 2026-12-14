import { redirect } from "next/navigation";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { CATEGORY_META, SPEND_CATEGORIES } from "@/lib/constants";
import { fmtUSD, monthLabel } from "@/lib/money";
import { Card, CardHeader, Badge } from "@/components/ui";
import { CategoryDonut, MonthlyBars } from "@/components/charts";

export const metadata = { title: "Insights — Nova Bank" };

export default async function InsightsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const txns = await prisma.transaction.findMany({
    where: { account: { userId: user.id }, createdAt: { gte: sixMonthsAgo } },
    select: { type: true, category: true, amount: true, description: true, createdAt: true },
  });

  // monthly income / spend
  const series: { month: string; label: string; income: number; spend: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    series.push({
      month: d.toLocaleDateString("en-US", { month: "short" }),
      label: monthLabel(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`),
      income: 0,
      spend: 0,
    });
  }
  const thisMonthIdx = 5;
  const categoryTotals = new Map<string, number>();
  const merchantTotals = new Map<string, number>();

  for (const t of txns) {
    const monthsBack =
      (now.getFullYear() - t.createdAt.getFullYear()) * 12 + (now.getMonth() - t.createdAt.getMonth());
    const slot = series[5 - Math.max(0, Math.min(5, monthsBack))];
    if (!slot) continue;
    if (t.type === "CREDIT") {
      slot.income += t.amount;
      continue;
    }
    slot.spend += t.amount;
    if (monthsBack === 0) {
      if (SPEND_CATEGORIES.includes(t.category)) {
        categoryTotals.set(t.category, (categoryTotals.get(t.category) ?? 0) + t.amount);
      } else if (!["TRANSFER", "P2P", "ADJUSTMENT", "LOAN", "DEPOSIT"].includes(t.category)) {
        categoryTotals.set(t.category, (categoryTotals.get(t.category) ?? 0) + t.amount);
      }
      if (t.category !== "TRANSFER" && t.category !== "ADJUSTMENT" && t.category !== "WITHDRAWAL") {
        merchantTotals.set(t.description, (merchantTotals.get(t.description) ?? 0) + t.amount);
      }
    }
  }

  const thisMonth = series[thisMonthIdx];
  const lastMonth = series[4];
  const income = thisMonth.income;
  const spend = thisMonth.spend;
  const net = income - spend;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
  const spendDelta =
    lastMonth.spend > 0 ? Math.round(((spend - lastMonth.spend) / lastMonth.spend) * 100) : null;

  const donutData = Array.from(categoryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([cat, value]) => ({
      name: CATEGORY_META[cat]?.label ?? cat,
      value,
      color: CATEGORY_META[cat]?.color ?? "#64748B",
    }));

  const topMerchants = Array.from(merchantTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const busiestCategory = donutData[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Insights</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          Understand your money — {monthLabel(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`)} and the last 6 months.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Income", value: income, icon: TrendingUp, tone: "text-success" },
          { label: "Spending", value: spend, icon: TrendingDown, tone: "text-text", delta: spendDelta },
          {
            label: "Net this month",
            value: net,
            icon: Wallet,
            tone: net >= 0 ? "text-success" : "text-danger",
          },
        ].map((s) => (
          <Card key={s.label} className="px-5 py-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-muted">{s.label}</p>
              <s.icon className={`h-4 w-4 ${s.tone}`} />
            </div>
            <p className={`mt-1.5 font-display text-xl font-bold tabular-nums ${s.tone}`}>
              {fmtUSD(s.value)}
            </p>
            {s.delta !== null && s.delta !== undefined && (
              <p className="mt-0.5 text-[11.5px] text-muted">
                {s.delta >= 0 ? "▲" : "▼"} {Math.abs(s.delta)}% vs last month
              </p>
            )}
          </Card>
        ))}
        <Card className="px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-muted">Savings rate</p>
            <Badge tone={savingsRate >= 20 ? "green" : savingsRate >= 0 ? "amber" : "red"}>
              {savingsRate}%
            </Badge>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-gradient-brand transition-all"
              style={{ width: `${Math.max(0, Math.min(100, savingsRate))}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-muted">Share of income you kept this month</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Income vs spending" subtitle="Last 6 months, all accounts" />
          <div className="px-3 py-4">
            <MonthlyBars data={series.map(({ month, income, spend }) => ({ month, income, spend }))} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Spending by category" subtitle="This month's debits" />
          <div className="px-5 py-6">
            {donutData.length > 0 ? (
              <CategoryDonut data={donutData} centerLabel="Spent" />
            ) : (
              <p className="py-10 text-center text-sm text-muted">
                No spending recorded yet this month.
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Top merchants */}
      <Card>
        <CardHeader
          title="Where your money went"
          subtitle={busiestCategory ? `Biggest category this month: ${busiestCategory.name}` : "Top recurring descriptions this month"}
        />
        {topMerchants.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">Nothing to show yet.</p>
        ) : (
          <div className="space-y-4 px-5 py-5">
            {topMerchants.map(([desc, total]) => {
              const pct = spend > 0 ? Math.round((total / spend) * 100) : 0;
              return (
                <div key={desc}>
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <span className="font-medium text-text">{desc}</span>
                    <span className="font-semibold tabular-nums text-text">{fmtUSD(total)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
