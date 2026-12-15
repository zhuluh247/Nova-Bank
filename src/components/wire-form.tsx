"use client";

import { useState } from "react";
import { Landmark, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button, Input, Label, Alert } from "@/components/ui";
import { fmtUSD } from "@/lib/money";

type Receipt = {
  reference: string;
  amountCents: number;
  balanceAfter: number;
  beneficiaryName: string;
  bankName: string;
  memo?: string;
  accountLast4: string;
};

export function WireForm({
  availableCents,
  routingNumber,
}: {
  availableCents: number;
  routingNumber: string;
}) {
  const [form, setForm] = useState({
    beneficiaryName: "",
    bankName: "",
    routingNumber: "",
    accountNumber: "",
    confirmAccount: "",
    amount: "",
    memo: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const amountCents = Math.round(
    (Number.parseFloat(form.amount.replace(/[$,\s]/g, "")) || 0) * 100
  );
  const exceeds =
    Number.isFinite(amountCents) && amountCents > availableCents && form.amount !== "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.accountNumber.replace(/\D/g, "") !== form.confirmAccount.replace(/\D/g, "")) {
      setError("Account numbers do not match. Check and try again.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/wire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Unable to send the wire. Please try again.");
        return;
      }
      setReceipt(data as Receipt);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (receipt) {
    return (
      <div className="mx-auto max-w-md animate-fade-up text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
        <h1 className="mt-4 font-display text-[24px] font-bold tracking-tight text-text">
          Wire sent
        </h1>
        <p className="mt-1.5 text-[14px] text-muted">
          {fmtUSD(receipt.amountCents)} to {receipt.beneficiaryName} at {receipt.bankName}
          {receipt.memo ? ` — "${receipt.memo}"` : ""}
        </p>

        <div className="mt-7 space-y-3 rounded-2xl border border-border bg-surface p-5 text-left">
          {[
            ["Reference", receipt.reference],
            ["Amount", fmtUSD(receipt.amountCents)],
            ["To account", `•••• ${receipt.accountLast4}`],
            ["New checking balance", fmtUSD(receipt.balanceAfter)],
            ["Type", "Domestic bank wire (ACH network)"],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted">{k}</span>
              <span className="font-semibold text-text">{v}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[12px] leading-relaxed text-muted">
          Wires submitted before 5:00 PM ET are processed the same business day. A confirmation
          has been added to your notifications.
        </p>

        <Button className="mt-6 w-full" size="lg" onClick={() => setReceipt(null)}>
          Send another wire
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-brand-soft text-accent">
          <Landmark className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-tight text-text">
            Wire transfer
          </h1>
          <p className="text-[12.5px] text-muted">
            Send a domestic bank wire to any U.S. account
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl border border-border bg-surface-2/50 px-5 py-3.5">
        <span className="text-[12.5px] font-medium text-muted">Available in checking</span>
        <span className="font-display text-[16px] font-bold text-text">
          {fmtUSD(availableCents)}
        </span>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        {error && <Alert tone="error" className="animate-shake">{error}</Alert>}

        <div>
          <Label htmlFor="w-beneficiary">Beneficiary name</Label>
          <Input
            id="w-beneficiary"
            placeholder="Full legal name of the recipient"
            value={form.beneficiaryName}
            onChange={set("beneficiaryName")}
            required
          />
        </div>

        <div>
          <Label htmlFor="w-bank">Beneficiary bank</Label>
          <Input
            id="w-bank"
            placeholder="e.g. JPMorgan Chase Bank"
            value={form.bankName}
            onChange={set("bankName")}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="w-routing">Routing number (9 digits)</Label>
            <Input
              id="w-routing"
              inputMode="numeric"
              placeholder="000000000"
              maxLength={9}
              value={form.routingNumber}
              onChange={(e) =>
                setForm((f) => ({ ...f, routingNumber: e.target.value.replace(/\D/g, "").slice(0, 9) }))
              }
              required
            />
          </div>
          <div>
            <Label htmlFor="w-account">Account number</Label>
            <Input
              id="w-account"
              inputMode="numeric"
              placeholder="4–17 digits"
              maxLength={17}
              value={form.accountNumber}
              onChange={(e) =>
                setForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, "").slice(0, 17) }))
              }
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="w-confirm">Confirm account number</Label>
          <Input
            id="w-confirm"
            inputMode="numeric"
            placeholder="Re-enter the account number"
            maxLength={17}
            value={form.confirmAccount}
            onChange={(e) =>
              setForm((f) => ({ ...f, confirmAccount: e.target.value.replace(/\D/g, "").slice(0, 17) }))
            }
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="w-amount">Amount (USD)</Label>
            <Input
              id="w-amount"
              inputMode="decimal"
              placeholder="0.00"
              value={form.amount}
              onChange={set("amount")}
              required
            />
            {exceeds && (
              <p className="mt-1.5 text-[11.5px] font-medium text-danger">
                Amount exceeds your available balance of {fmtUSD(availableCents)}.
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="w-memo">Memo (optional)</Label>
            <Input
              id="w-memo"
              placeholder="e.g. Invoice 2214"
              value={form.memo}
              onChange={set("memo")}
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={loading}
          disabled={
            !form.beneficiaryName ||
            !form.bankName ||
            form.routingNumber.length !== 9 ||
            form.accountNumber.length < 4 ||
            !form.amount ||
            exceeds
          }
        >
          Send wire <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="text-[11.5px] leading-relaxed text-muted">
          Double-check the beneficiary details — wire transfers cannot be reversed once sent.
          Your Nova routing number is {routingNumber}.
        </p>
      </form>
    </div>
  );
}
