import { redirect } from "next/navigation";
import { Gavel, HandCoins } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, fmtDateTime } from "@/lib/money";
import { Card, CardHeader, Badge, EmptyState, Avatar } from "@/components/ui";
import { initials } from "@/lib/money";
import { LoanDecision } from "@/components/admin-loan-decision";

export default async function AdminLoansPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");

  const loans = await prisma.loan.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { firstName: true, lastName: true, email: true } } },
  });

  const pending = loans.filter((l) => l.status === "PENDING");
  const decided = loans.filter((l) => l.status !== "PENDING");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Loans</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          {pending.length} pending application{pending.length === 1 ? "" : "s"} — approving disburses
          funds instantly to the customer&apos;s checking account.
        </p>
      </div>

      {/* Pending queue */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 font-display text-[15px] font-semibold text-text">
          <Gavel className="h-4 w-4 text-amber-500" /> Pending review
        </h2>
        {pending.length === 0 ? (
          <Card>
            <EmptyState icon={<Gavel className="h-5 w-5" />} title="Queue is clear" body="No applications waiting for a decision." />
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((l) => (
              <Card key={l.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar text={initials(l.user.firstName, l.user.lastName)} size={40} />
                    <div>
                      <p className="text-[14px] font-semibold text-text">
                        {l.user.firstName} {l.user.lastName}
                      </p>
                      <p className="text-[12px] text-muted">{l.user.email}</p>
                    </div>
                  </div>
                  <Badge tone="amber">PENDING</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-border bg-surface-2/50 px-4 py-3">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wide text-muted">Amount</p>
                    <p className="font-display text-[15px] font-bold">{fmtUSD(l.amount)}</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wide text-muted">Term</p>
                    <p className="font-display text-[15px] font-bold">{l.termMonths} mo</p>
                  </div>
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wide text-muted">Applied</p>
                    <p className="text-[12px] font-semibold text-text">{fmtDateTime(l.createdAt)}</p>
                  </div>
                </div>
                <p className="mt-3 rounded-xl border border-border px-4 py-2.5 text-[12.5px] leading-relaxed text-muted">
                  <span className="font-semibold text-text">Purpose:</span> {l.purpose}
                </p>
                <div className="mt-4">
                  <LoanDecision loanId={l.id} defaultAprBps={890} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <Card>
        <CardHeader
          title="Decision history"
          subtitle="All processed applications"
          action={
            <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
              <HandCoins className="h-3.5 w-3.5" /> {decided.length} processed
            </span>
          }
        />
        {decided.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-muted">No decisions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Term</th>
                  <th className="px-4 py-3 font-semibold">APR</th>
                  <th className="px-4 py-3 font-semibold">Monthly</th>
                  <th className="px-4 py-3 font-semibold">Decision</th>
                  <th className="px-5 py-3 font-semibold">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {decided.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-surface-2/50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-text">
                        {l.user.firstName} {l.user.lastName}
                      </p>
                      <p className="text-[11.5px] text-muted">{l.user.email}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{fmtUSD(l.amount)}</td>
                    <td className="px-4 py-3 text-muted">{l.termMonths} mo</td>
                    <td className="px-4 py-3 tabular-nums text-muted">
                      {l.aprBps !== null ? `${(l.aprBps / 100).toFixed(2)}%` : "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted">
                      {l.monthlyPayment !== null ? fmtUSD(l.monthlyPayment) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={l.status === "APPROVED" ? "green" : "red"}>{l.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-muted">{l.decidedAt ? fmtDateTime(l.decidedAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
