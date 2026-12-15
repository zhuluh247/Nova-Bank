"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button, Input, Label, Alert } from "@/components/ui";

/**
 * Identity re-verification gate for the wire transfer page:
 * password + the 6-digit code sent to the user's phone and email.
 */
export function WireGate({
  firstName,
  contactLine,
}: {
  firstName?: string;
  contactLine?: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/wire/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, code }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Unable to verify. Please try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-brand-soft text-accent">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-tight text-text">
            Verify your identity
          </h1>
          <p className="text-[12.5px] text-muted">
            Required before sending a wire transfer
          </p>
        </div>
      </div>

      <p className="mt-4 rounded-xl border border-border bg-surface-2/60 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
        {firstName ? `${firstName}, w` : "W"}e sent a 6-digit verification code to{" "}
        <span className="font-semibold text-text">{contactLine ?? "your phone number and email"}</span>.
        Confirm your password and the code to continue.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        {error && <Alert tone="error" className="animate-shake">{error}</Alert>}

        <div>
          <Label htmlFor="wire-password">Password</Label>
          <Input
            id="wire-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="wire-code">6-digit code</Label>
          <Input
            id="wire-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            className="text-center font-display text-lg font-bold tracking-[0.5em]"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={loading}
          disabled={password.length === 0 || code.length !== 6}
        >
          Verify & continue
        </Button>
      </form>
    </div>
  );
}
