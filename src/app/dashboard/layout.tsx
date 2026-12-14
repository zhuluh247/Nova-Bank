import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";
import { SuspendedScreen } from "@/components/suspended-screen";

export const metadata = { title: "Dashboard — Nova Bank" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");

  if (user.status === "FROZEN") {
    return <SuspendedScreen firstName={user.firstName} />;
  }

  const unread = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });

  return (
    <AppShell
      variant="user"
      unread={unread}
      user={{ firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role }}
    >
      {children}
    </AppShell>
  );
}
