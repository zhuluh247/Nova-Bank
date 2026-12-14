"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Alert } from "@/components/ui";
import { cn } from "@/lib/utils";

type Fields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  agree: boolean;
};

function scorePassword(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

const STRENGTH = [
  { label: "Too weak", color: "bg-danger", text: "text-danger" },
  { label: "Fair", color: "bg-amber-500", text: "text-amber-500" },
  { label: "Good", color: "bg-cyan-500", text: "text-cyan-500" },
  { label: "Strong", color: "bg-emerald-500", text: "text-emerald-500" },
  { label: "Excellent", color: "bg-emerald-500", text: "text-emerald-500" },
];

export function RegisterForm() {
  const router = useRouter();
  const [f, setF] = useState<Fields>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    agree: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = useMemo(() => scorePassword(f.password), [f.password]);

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setF((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (f.password !== f.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (strength < 2) {
      setError("Please choose a stronger password (8+ characters, mix letters and numbers).");
      return;
    }
    if (!f.agree) {
      setError("Please review and accept the account terms to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: f.firstName,
          lastName: f.lastName,
          email: f.email,
          phone: f.phone,
          password: f.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create your account");
        return;
      }
      router.push("/verify");
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-[26px] font-bold tracking-tight text-text">Open your account</h1>
      <p className="mt-1.5 text-[14px] text-muted">
        Two accounts included — everyday checking plus 4.50% APY high-yield savings. Takes about two minutes.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {error && <Alert tone="error" className="animate-shake">{error}</Alert>}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="firstName">First name</Label>
            <Input id="firstName" value={f.firstName} onChange={(e) => set("firstName", e.target.value)} placeholder="Ava" required />
          </div>
          <div>
            <Label htmlFor="lastName">Last name</Label>
            <Input id="lastName" value={f.lastName} onChange={(e) => set("lastName", e.target.value)} placeholder="Thompson" required />
          </div>
        </div>

        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" required />
        </div>

        <div>
          <Label htmlFor="phone" hint="Optional">Mobile number</Label>
          <Input id="phone" type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="(555) 000-1234" />
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => set("password", e.target.value)}
            placeholder="8+ characters"
            required
          />
          {f.password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      i < strength ? STRENGTH[strength].color : "bg-surface-2"
                    )}
                  />
                ))}
              </div>
              <span className={cn("text-[11px] font-semibold", STRENGTH[strength].text)}>
                {STRENGTH[strength].label}
              </span>
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={f.confirm}
            onChange={(e) => set("confirm", e.target.value)}
            placeholder="Repeat your password"
            required
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-muted">
          <input
            type="checkbox"
            checked={f.agree}
            onChange={(e) => set("agree", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border accent-cyan-600"
          />
          <span>
            I agree to the Nova Bank <span className="font-semibold text-text">Deposit Account
            Agreement</span>, <span className="font-semibold text-text">Terms of Service</span> and{" "}
            <span className="font-semibold text-text">Privacy Policy</span>, and confirm the information
            provided is accurate. New accounts receive a $150.00 welcome deposit.
          </span>
        </label>

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-muted">
        Already banking with Nova?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
