import { redirect } from "next/navigation";
import { HandCoins } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD } from "@/lib/money";
import { Card, CardHeader, Badge, EmptyState, Alert } from "@/components/ui";
import { LoanForm } from "@/components/loan-form";

export const metadata = { title: "Loans — Nova Bank" };

const STATUS_TONE: Record<string, "amber" | "green" | "red"> = {
  PENDING: "amber",
  APPROVED: "green",
  DECLINED: "red",
};

export default async function LoansPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const loans = await prisma.loan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const hasPending = loans.some((l) => l.status === "PENDING");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Loans</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          Personal loans from $1,000 to $50,000 — approved funds land instantly in checking.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title="Apply for a loan" subtitle="One application at a time" />
          <div className="p-5">
            {hasPending ? (
              <Alert>
                You already have an application under review. We&apos;ll notify you the moment a
                decision is made.
              </Alert>
            ) : (
              <LoanForm />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Your applications" subtitle="Decisions are made within one business day" />
          {loans.length === 0 ? (
            <EmptyState
              icon={<HandCoins className="h-5 w-5" />}
              title="No loan applications yet"
              body="When you apply, your application status, rate and monthly payment will appear here."
            />
          ) : (
            <div className="divide-y divide-border">
              {loans.map((l) => (
                <div key={l.id} className="px-5 py-4">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-[16px] font-bold text-text">{fmtUSD(l.amount)}</p>
                    <Badge tone={STATUS_TONE[l.status] ?? "gray"}>{l.status}</Badge>
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {l.termMonths} months · {l.purpose}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted/80">
                    Applied {new Date(l.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                  </p>
                  {l.status === "APPROVED" && l.monthlyPayment !== null && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge tone="violet">
                        {l.aprBps !== null ? `${(l.aprBps / 100).toFixed(2)}% APR` : "Rate on file"}
                      </Badge>
                      <Badge tone="cyan">
                        {fmtUSD(l.monthlyPayment)}/mo payment
                      </Badge>
                    </div>
                  )}
                  {l.status === "DECLINED" && (
                    <p className="mt-2 text-[12px] text-muted">
                      Not approved this time — feel free to apply again in the future.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
