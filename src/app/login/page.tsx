import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Sign in — Nova Bank" };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");

  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
