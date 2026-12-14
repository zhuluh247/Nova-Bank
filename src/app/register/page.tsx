import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Open an account — Nova Bank" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");

  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  );
}
