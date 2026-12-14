"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { Button, Input, Label, Alert } from "@/components/ui";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in");
        return;
      }
      router.push("/verify");
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setEmail("demo@novabank.com");
    setPassword("Demo@2024!");
  }

  return (
    <div>
      <h1 className="font-display text-[26px] font-bold tracking-tight text-text">Welcome back</h1>
      <p className="mt-1.5 text-[14px] text-muted">Sign in to your Nova Bank account.</p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {error && <Alert tone="error" className="animate-shake">{error}</Alert>}

        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
            >
              {show ? <EyeOff className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} /> : <Eye className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Continue
        </Button>
      </form>

      <button
        type="button"
        onClick={fillDemo}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-border px-4 py-2.5 text-[13px] font-medium text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <Sparkles className="h-4 w-4" />
        Use demo customer credentials
      </button>

      <p className="mt-6 text-center text-[13.5px] text-muted">
        New to Nova?{" "}
        <Link href="/register" className="font-semibold text-accent hover:underline">
          Open an account
        </Link>
      </p>
      <p className="mt-2 text-center text-[12px] text-muted/80">
        Trouble signing in?{" "}
        <Link href="/support" className="underline hover:text-text">
          Contact support
        </Link>
      </p>

      <p className="mt-8 rounded-xl border border-border bg-surface-2/60 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted">
        Demo environment — sign-in is protected by a simulated 2-step verification with a fixed
        demo code. Administrator access: <span className="font-semibold text-text">admin@novabank.com / Admin@2024!</span>
      </p>
    </div>
  );
}
