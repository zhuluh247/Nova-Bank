import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeftRight, BadgeCheck, Gavel, LifeBuoy, TrendingUp, Users, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, fmtDate, initials, maskAccount } from "@/lib/money";
import { Card, CardHeader, Badge, Avatar, Button } from "@/components/ui";
import { TxnList } from "@/components/txn";

export default async function AdminOverviewPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

  const [
    userCount,
    accounts,
    txnCount30d,
    pendingLoans,
    openTickets,
    recentUsers,
    recentTxns,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.account.findMany({ select: { balance: true } }),
    prisma.transaction.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.loan.count({ where: { status: "PENDING" } }),
    prisma.supportMessage.count({ where: { status: "OPEN" } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        account: {
          select: { type: true, accountNumber: true, user: { select: { firstName: true, lastName: true } } },
        },
      },
    }),
  ]);

  const totalHeld = accounts.reduce((s, a) => s + a.balance, 0);

  const kpis = [
    { label: "Customers", value: userCount.toLocaleString("en-US"), icon: Users, tone: "text-accent" },
    { label: "Deposits held", value: fmtUSD(totalHeld), icon: Wallet, tone: "text-success" },
    { label: "Transactions (30d)", value: txnCount30d.toLocaleString("en-US"), icon: ArrowLeftRight, tone: "text-violet-500" },
    { label: "Pending loans", value: pendingLoans.toLocaleString("en-US"), icon: Gavel, tone: pendingLoans > 0 ? "text-amber-500" : "text-muted" },
    { label: "Open tickets", value: openTickets.toLocaleString("en-US"), icon: LifeBuoy, tone: openTickets > 0 ? "text-amber-500" : "text-muted" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Operations console</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Signed in as {admin.firstName} {admin.lastName} — full money, card, user and loan controls.
          </p>
        </div>
        <Badge tone="violet">
          <BadgeCheck className="h-3.5 w-3.5" /> Administrator
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <Card key={k.label} className="px-4 py-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{k.label}</p>
              <k.icon className={`h-4 w-4 ${k.tone}`} />
            </div>
            <p className="mt-2 font-display text-[19px] font-bold tabular-nums text-text">{k.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent signups */}
        <Card>
          <CardHeader
            title="Newest customers"
            subtitle="Latest accounts opened"
            action={
              <Link href="/admin/users">
                <Button variant="secondary" size="sm">All users</Button>
              </Link>
            }
          />
          <div className="divide-y divide-border">
            {recentUsers.map((u) => (
              <Link
                key={u.id}
                href={`/admin/users/${u.id}`}
                className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60"
              >
                <Avatar text={initials(u.firstName, u.lastName)} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-text">
                    {u.firstName} {u.lastName}
                  </p>
                  <p className="truncate text-[12px] text-muted">{u.email}</p>
                </div>
                <div className="text-right">
                  <Badge tone={u.kycStatus === "VERIFIED" ? "green" : "amber"}>{u.kycStatus}</Badge>
                  <p className="mt-1 text-[11px] text-muted">{fmtDate(u.createdAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent transactions */}
        <Card>
          <CardHeader
            title="Latest ledger activity"
            subtitle="Most recent posted transactions"
            action={
              <Link href="/admin/transactions">
                <Button variant="secondary" size="sm">Ledger</Button>
              </Link>
            }
          />
          <TxnList
            txns={recentTxns.map((t) => ({
              ...t,
              createdAt: t.createdAt,
            }))}
            accountLabels={Object.fromEntries(
              recentTxns.map((t) => [
                t.accountId,
                `${t.account.user.firstName} ${t.account.user.lastName} · ${t.account.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(t.account.accountNumber)}`,
              ])
            )}
          />
        </Card>
      </div>

      {/* Quick actions */}
      <Card className="p-5">
        <p className="mb-4 font-display text-[15px] font-semibold">Quick actions</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/admin/transactions", label: "Post a credit / debit", body: "Move money into any account", icon: TrendingUp },
            { href: "/admin/users", label: "Manage a customer", body: "Balances, KYC, freeze, cards", icon: Users },
            { href: "/admin/loans", label: "Review loan queue", body: `${pendingLoans} pending decision${pendingLoans === 1 ? "" : "s"}`, icon: Gavel },
            { href: "/admin/support", label: "Support inbox", body: `${openTickets} open ticket${openTickets === 1 ? "" : "s"}`, icon: LifeBuoy },
          ].map((qa) => (
            <Link
              key={qa.href}
              href={qa.href}
              className="group rounded-2xl border border-border p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand-soft text-accent">
                <qa.icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold text-text">{qa.label}</p>
              <p className="mt-0.5 text-[12px] text-muted">{qa.body}</p>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
