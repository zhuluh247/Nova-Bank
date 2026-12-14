import { redirect } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, maskAccount, relativeTime } from "@/lib/money";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { TransferForm } from "@/components/transfer-form";
import { initials } from "@/lib/money";

export const metadata = { title: "Send money — Nova Bank" };

export default async function TransferPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const accounts = await prisma.account.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
  });

  const transfers = await prisma.transfer.findMany({
    where: { OR: [{ fromUserId: user.id }, { toUserId: user.id }] },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: {
      fromUser: { select: { firstName: true, lastName: true, email: true } },
      toUser: { select: { firstName: true, lastName: true, email: true } },
    },
  });

  const options = accounts.map((a) => ({
    id: a.id,
    label: `${a.type === "CHECKING" ? "Everyday Checking" : "High-Yield Savings"} ${maskAccount(a.accountNumber)}`,
    balance: a.balance,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Send money</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          Instant, free transfers to any Nova Bank customer by email.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <TransferForm accounts={options} />

        <Card>
          <CardHeader title="Recent transfers" subtitle="Your last 8 person-to-person transfers" />
          {transfers.length === 0 ? (
            <EmptyState
              icon={<ArrowUpRight className="h-5 w-5" />}
              title="No transfers yet"
              body="Send your first transfer and it will show up here instantly."
            />
          ) : (
            <div className="divide-y divide-border">
              {transfers.map((t) => {
                const outgoing = t.fromUserId === user.id;
                const counterparty = outgoing ? t.toUser : t.fromUser;
                return (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        outgoing ? "bg-violet-500/10 text-violet-500" : "bg-emerald-500/10 text-emerald-500"
                      }`}
                    >
                      {outgoing ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                    </span>
                    <Avatar
                      text={initials(counterparty.firstName, counterparty.lastName)}
                      size={32}
                      className="hidden sm:inline-flex"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-text">
                        {counterparty.firstName} {counterparty.lastName}
                      </p>
                      <p className="truncate text-[12px] text-muted">
                        {relativeTime(t.createdAt)}
                        {t.memo ? ` · ${t.memo}` : ""}
                      </p>
                    </div>
                    <p className={`text-[13.5px] font-bold tabular-nums ${outgoing ? "text-text" : "text-success"}`}>
                      {outgoing ? "−" : "+"}
                      {fmtUSD(t.amount).replace("-", "")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
