import { redirect } from "next/navigation";
import { CreditCard } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { maskAccount } from "@/lib/money";
import { Card, CardHeader, EmptyState, Button } from "@/components/ui";
import { VirtualCard, CardControls } from "@/components/virtual-card";
import Link from "next/link";

export const metadata = { title: "Cards — Nova Bank" };

export default async function CardsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const cards = await prisma.card.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { account: { select: { type: true, accountNumber: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Cards</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          Your virtual Visa debit cards — reveal details, copy numbers and freeze instantly.
        </p>
      </div>

      {cards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CreditCard className="h-5 w-5" />}
            title="No cards yet"
            body="Virtual cards are issued by the Nova operations team once your identity is verified. Check back after verification, or open a support ticket."
            action={
              <Link href="/support">
                <Button variant="secondary" size="sm">Contact support</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {cards.map((card) => (
            <div key={card.id} className="space-y-4">
              <VirtualCard
                card={{
                  id: card.id,
                  number: card.number,
                  last4: card.last4,
                  holder: card.holder,
                  expMonth: card.expMonth,
                  expYear: card.expYear,
                  cvv: card.cvv,
                  status: card.status,
                  dailyLimit: card.dailyLimit,
                  brand: card.brand,
                  accountLabel: `${card.account.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(card.account.accountNumber)}`,
                }}
              />
              <Card>
                <CardHeader
                  title="Card controls"
                  subtitle={`Issued ${new Date(card.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`}
                />
                <div className="p-5">
                  <CardControls
                    card={{
                      id: card.id,
                      number: card.number,
                      last4: card.last4,
                      holder: card.holder,
                      expMonth: card.expMonth,
                      expYear: card.expYear,
                      cvv: card.cvv,
                      status: card.status,
                      dailyLimit: card.dailyLimit,
                      brand: card.brand,
                    }}
                  />
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
