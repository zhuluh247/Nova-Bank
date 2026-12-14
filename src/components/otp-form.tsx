"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Alert } from "@/components/ui";
import { cn } from "@/lib/utils";

const CODE = process.env.NEXT_PUBLIC_OTP_DEMO_CODE || "245424";

export function OtpForm({ firstName }: { firstName?: string }) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    inputs.current[0]?.focus();
    return () => clearInterval(t);
  }, []);

  const mmss = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  function setDigit(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) return;
    const next = [...digits];
    for (let i = 0; i < clean.length && index + i < 6; i++) {
      next[index + i] = clean[i];
    }
    setDigits(next);
    const filled = next.every((d) => d !== "");
    const focusIdx = Math.min(index + clean.length, 5);
    if (!filled) inputs.current[focusIdx]?.focus();
    if (filled) void verify(next.join(""));
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        next[index - 1] = "";
        setDigits(next);
        inputs.current[index - 1]?.focus();
      }
      setError(null);
    }
    if (e.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < 5) inputs.current[index + 1]?.focus();
  }

  async function verify(code: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid code");
        setDigits(Array(6).fill(""));
        inputs.current[0]?.focus();
        return;
      }
      router.replace(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-[26px] font-bold tracking-tight text-text">
        {firstName ? `Verify it's you, ${firstName}` : "Two-step verification"}
      </h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
        For your security, enter the 6-digit verification code we generated for this session.
      </p>

      <div
        className={cn("mt-7 flex justify-between gap-2 sm:gap-3", error && "animate-shake")}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text").replace(/\D/g, "");
          if (text.length === 6) {
            e.preventDefault();
            const next = text.split("");
            setDigits(next);
            void verify(text);
          }
        }}
      >
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={1}
            aria-label={`Digit ${i + 1}`}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            className={cn(
              "h-14 w-full max-w-[56px] rounded-xl border bg-surface text-center font-display text-xl font-bold text-text transition-all",
              d ? "border-transparent ring-focus bg-gradient-brand-soft" : "border-border",
              error && "border-danger/60"
            )}
          />
        ))}
      </div>

      {error && (
        <Alert tone="error" className="mt-4 animate-shake">
          {error}
        </Alert>
      )}

      <Button
        type="button"
        className="mt-6 w-full"
        size="lg"
        loading={loading}
        disabled={digits.some((d) => !d)}
        onClick={() => verify(digits.join(""))}
      >
        Verify & continue
      </Button>

      <div className="mt-5 space-y-2 text-center">
        <p className="text-[13px] text-muted">
          Code expires in <span className="font-semibold text-text tabular-nums">{mmss}</span>
        </p>
        <p className="inline-flex items-center gap-2 rounded-full border border-dashed border-border bg-surface-2/60 px-4 py-1.5 text-[12px] text-muted">
          Demo mode — your verification code is{" "}
          <span className="font-mono font-bold tracking-widest text-accent">{CODE}</span>
        </p>
      </div>
    </div>
  );
}
