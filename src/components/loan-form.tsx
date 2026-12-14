"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HandCoins } from "lucide-react";
import { Button, Input, Label, Select, Alert, Textarea } from "@/components/ui";
import { fmtUSD, parseUSD } from "@/lib/money";
import { LOAN_TERMS } from "@/lib/constants";

export function LoanForm() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [amountCents, setAmountCents] = useState<number | null>(null);
  const [term, setTerm] = useState<string>(String(LOAN_TERMS[0]));
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  function onAmount(v: string) {
    setAmount(v);
    setAmountCents(parseUSD(v));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!amountCents) {
      setError("Enter a valid amount.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, termMonths: Number(term), purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to submit your application");
        return;
      }
      setSuccess(true);
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <Alert tone="success">
        Application received. The Nova operations team reviews applications within one business
        day — you&apos;ll get a notification as soon as a decision is made.
      </Alert>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <div>
        <Label htmlFor="loan-amount">Amount</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-bold text-muted">$</span>
          <Input
            id="loan-amount"
            inputMode="decimal"
            placeholder="5,000.00"
            value={amount}
            onChange={(e) => onAmount(e.target.value)}
            className="h-13 pl-9 font-display text-lg font-bold"
            style={{ height: 52 }}
            required
          />
        </div>
        <p className="mt-1.5 text-[12px] text-muted">From {fmtUSD(100_000)} to {fmtUSD(5_000_000)}</p>
      </div>
      <div>
        <Label htmlFor="loan-term">Term</Label>
        <Select id="loan-term" value={term} onChange={(e) => setTerm(e.target.value)}>
          {LOAN_TERMS.map((t) => (
            <option key={t} value={t}>
              {t} months
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="loan-purpose">Purpose</Label>
        <Textarea
          id="loan-purpose"
          placeholder="What will you use the funds for? (e.g. Debt consolidation, home improvement)"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          required
          minLength={10}
        />
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        <HandCoins className="h-4 w-4" /> Submit application
      </Button>
      <p className="text-[11.5px] leading-relaxed text-muted">
        By applying, you authorize Nova Bank to review your application and verify the information
        provided. APR starts around 6.99% and is set at approval by the credit team.
      </p>
    </form>
  );
}
