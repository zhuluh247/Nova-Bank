import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { OtpForm } from "@/components/otp-form";
import { getOtpPendingUserId } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { contactLine } from "@/lib/utils";

export const metadata = { title: "Verify — Nova Bank" };

export default async function VerifyPage() {
  const userId = await getOtpPendingUserId();
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({ where: { id: userId } });

  return (
    <AuthShell>
      <OtpForm
        firstName={user?.firstName}
        contactLine={user ? contactLine(user.email, user.phone) : undefined}
      />
    </AuthShell>
  );
}
