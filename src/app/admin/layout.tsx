import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";

export const metadata = { title: "Admin — Nova Bank" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <AppShell
      variant="admin"
      user={{ firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role }}
    >
      {children}
    </AppShell>
  );
}
