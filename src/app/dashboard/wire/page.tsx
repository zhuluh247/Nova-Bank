import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser, getWireVerifiedUserId } from "@/lib/session";
import { contactLine } from "@/lib/utils";
import { WireGate } from "@/components/wire-gate";
import { WireForm } from "@/components/wire-form";
import { BRAND } from "@/lib/constants";

export const metadata = { title: "Wire transfer — Nova Bank" };

export default async function WirePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.status === "FROZEN") redirect("/dashboard");

  const contact = contactLine(user.email, user.phone);

  const wireUserId = await getWireVerifiedUserId();
  if (!wireUserId || wireUserId !== user.id) {
    return (
      <WireGate
        firstName={user.firstName}
        contactLine={contact}
      />
    );
  }

  const checking = await prisma.account.findFirst({
    where: { userId: user.id, type: "CHECKING", status: "ACTIVE" },
  });

  return (
    <WireForm
      availableCents={checking?.balance ?? 0}
      routingNumber={BRAND.routingNumber}
    />
  );
}
