import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, Banknote, CreditCard, Gavel, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, fmtDate, fmtDateTime, initials, maskAccount } from "@/lib/money";
import { Card, CardHeader, Badge, Avatar, Button } from "@/components/ui";
import { TxnList } from "@/components/txn";
import {
  AdjustBalanceButton,
  IssueCardButton,
  KycButtons,
  UserStatusButton,
  RoleButton,
  AccountFreezeButton,
} from "@/components/admin-user-actions";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      accounts: { orderBy: { createdAt: "asc" } },
      cards: { include: { account: { select: { type: true, accountNumber: true } } }, orderBy: { createdAt: "desc" } },
      loans: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!user) notFound();

  const recentTxns = await prisma.transaction.findMany({
    where: { account: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const total = user.accounts.reduce((s, a) => s + a.balance, 0);
  const frozen = user.status === "FROZEN";

  const addr = [user.street, user.city, user.state, user.zip].filter(Boolean).join(", ");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-text">
          <ArrowLeft className="h-4 w-4" /> All customers
        </Link>
      </div>

      {/* Header */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-brand opacity-90" />
        <div className="px-6 pb-6 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="rounded-full border-4 border-surface shadow-card">
                <Avatar text={initials(user.firstName, user.lastName)} size={56} />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-text">
                  {user.firstName} {user.lastName}
                </h1>
                <p className="text-[13px] text-muted">
                  {user.email} · Joined {fmtDate(user.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={user.kycStatus === "VERIFIED" ? "green" : user.kycStatus === "PENDING" ? "amber" : "red"}>
                KYC {user.kycStatus}
              </Badge>
              <Badge tone={frozen ? "red" : "green"}>{frozen ? "FROZEN" : "ACTIVE"}</Badge>
              <Badge tone={user.role === "ADMIN" ? "violet" : "gray"}>{user.role}</Badge>
              <Badge tone="cyan">{fmtUSD(total)} held</Badge>
            </div>
          </div>
        </div>
      </Card>

      {frozen && (
        <Card className="border-red-500/30 bg-red-500/5 px-5 py-4">
          <p className="text-[13px] font-medium text-danger">
            This customer is suspended — sign-ins show a suspension notice and all money movement is blocked until unfrozen.
          </p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {/* Left column */}
        <div className="space-y-4">
          {/* Accounts */}
          <Card>
            <CardHeader
              title="Accounts"
              subtitle={`${user.accounts.length} account${user.accounts.length === 1 ? "" : "s"} · ${fmtUSD(total)} total`}
            />
            <div className="divide-y divide-border">
              {user.accounts.map((a) => (
                <div key={a.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-display text-[14px] font-semibold text-text">
                          {a.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"}
                        </p>
                        <Badge tone={a.status === "ACTIVE" ? "green" : "red"}>{a.status}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-[12px] text-muted">
                        {maskAccount(a.accountNumber)} · Routing {a.routingNumber}
                      </p>
                    </div>
                    <p className="font-display text-xl font-bold tabular-nums text-text">{fmtUSD(a.balance)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <AdjustBalanceButton
                      userId={user.id}
                      accountId={a.id}
                      accountLabel={`${a.type === "CHECKING" ? "checking" : "savings"} account`}
                      currentBalance={a.balance}
                    />
                    <AccountFreezeButton accountId={a.id} status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Recent transactions */}
          <Card>
            <CardHeader title="Recent transactions" subtitle="Latest 10 across all accounts" />
            <TxnList
              txns={recentTxns}
              accountLabels={Object.fromEntries(
                user.accounts.map((a) => [a.id, `${a.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(a.accountNumber)}`])
              )}
            />
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Controls */}
          <Card>
            <CardHeader title="Operations" subtitle="Money, status and access controls" />
            <div className="space-y-5 px-5 py-5">
              <div>
                <p className="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-muted">
                  <ShieldCheck className="h-3.5 w-3.5" /> Identity verification
                </p>
                <KycButtons userId={user.id} kycStatus={user.kycStatus} />
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-muted">
                  <Banknote className="h-3.5 w-3.5" /> Account access
                </p>
                <UserStatusButton userId={user.id} status={user.status} />
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-muted">
                  <Gavel className="h-3.5 w-3.5" /> Role
                </p>
                <RoleButton userId={user.id} role={user.role} />
              </div>
            </div>
          </Card>

          {/* Cards */}
          <Card>
            <CardHeader
              title="Cards"
              subtitle={`${user.cards.length} virtual card${user.cards.length === 1 ? "" : "s"}`}
              action={
                user.accounts.length > 0 && (
                  <IssueCardButton
                    userId={user.id}
                    accounts={user.accounts.map((a) => ({
                      id: a.id,
                      label: `${a.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(a.accountNumber)}`,
                    }))}
                  />
                )
              }
            />
            {user.cards.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted">No cards issued yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {user.cards.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand-soft text-accent">
                        <CreditCard className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[13.5px] font-semibold text-text">
                          {c.brand} •••• {c.last4}
                        </p>
                        <p className="text-[11.5px] text-muted">
                          {c.account.type === "CHECKING" ? "Checking" : "Savings"} {maskAccount(c.account.accountNumber)} · exp{" "}
                          {String(c.expMonth).padStart(2, "0")}/{String(c.expYear).slice(-2)} · {fmtUSD(c.dailyLimit)}/day
                        </p>
                      </div>
                    </div>
                    <Badge tone={c.status === "ACTIVE" ? "green" : "red"}>{c.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Loans */}
          <Card>
            <CardHeader title="Loans" subtitle={`${user.loans.length} application${user.loans.length === 1 ? "" : "s"}`} />
            {user.loans.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted">No loan applications.</p>
            ) : (
              <div className="divide-y divide-border">
                {user.loans.map((l) => (
                  <div key={l.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[13.5px] font-semibold text-text">{fmtUSD(l.amount)} · {l.termMonths}mo</p>
                      <Badge tone={l.status === "PENDING" ? "amber" : l.status === "APPROVED" ? "green" : "red"}>
                        {l.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {l.purpose} · applied {fmtDateTime(l.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Profile info */}
          <Card>
            <CardHeader title="Customer details" />
            <div className="space-y-2.5 px-5 py-5 text-[13px]">
              {[
                ["Phone", user.phone || "—"],
                ["Address", addr || "—"],
                ["Email", user.email],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4">
                  <span className="text-muted">{label}</span>
                  <span className="text-right font-medium text-text">{value}</span>
                </div>
              ))}
              <div className="pt-2">
                <Link href="/admin/transactions">
                  <Button variant="secondary" size="sm" className="w-full">Open global ledger</Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
