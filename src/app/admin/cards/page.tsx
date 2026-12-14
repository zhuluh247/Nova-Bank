import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, fmtDate, maskAccount } from "@/lib/money";
import { Card, CardHeader, Badge, EmptyState } from "@/components/ui";
import { AdminCardRowActions } from "@/components/virtual-card";

export default async function AdminCardsPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");

  const cards = await prisma.card.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      account: { select: { type: true, accountNumber: true } },
    },
  });

  const active = cards.filter((c) => c.status === "ACTIVE").length;
  const frozen = cards.length - active;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Cards</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          {cards.length} virtual cards across all customers — {active} active, {frozen} frozen.
        </p>
      </div>

      <Card>
        <CardHeader title="All issued cards" subtitle="Freeze or unfreeze instantly — the customer sees the change in real time" />
        {cards.length === 0 ? (
          <EmptyState title="No cards issued" body="Issue cards from a customer's profile page." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Card</th>
                  <th className="px-4 py-3 font-semibold">Linked account</th>
                  <th className="px-4 py-3 font-semibold">Daily limit</th>
                  <th className="px-4 py-3 font-semibold">Issued</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {cards.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-surface-2/50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-text">
                        {c.user.firstName} {c.user.lastName}
                      </p>
                      <p className="text-[11.5px] text-muted">{c.user.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-text">
                      {c.brand} •••• {c.last4}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {c.account.type === "CHECKING" ? "Checking" : "Savings"} {maskAccount(c.account.accountNumber)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted">{fmtUSD(c.dailyLimit)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{fmtDate(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={c.status === "ACTIVE" ? "green" : "red"}>{c.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <AdminCardRowActions cardId={c.id} frozen={c.status === "FROZEN"} />
                    </td>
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
