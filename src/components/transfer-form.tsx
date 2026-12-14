"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, CircleCheck, Send } from "lucide-react";
import { Button, Card, Input, Label, Select, Alert } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { fmtUSD, parseUSD, initials } from "@/lib/money";
import { cn } from "@/lib/utils";

export type AccountOption = { id: string; label: string; balance: number };

type Lookup = { found: boolean; name?: string; email?: string };

export function TransferForm({ accounts }: { accounts: AccountOption[] }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [amountCents, setAmountCents] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [memo, setMemo] = useState("");
  const [fromId, setFromId] = useState(accounts[0]?.id ?? "");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [lookupState, setLookupState] = useState<"idle" | "checking" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<null | {
    amount: number;
    to: string;
    name: string;
    ref: string;
    when: string;
    fromLabel: string;
  }>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const from = useMemo(() => accounts.find((a) => a.id === fromId), [accounts, fromId]);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    const value = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setLookup(null);
      setLookupState("idle");
      return;
    }
    setLookupState("checking");
    debounce.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/transfers/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: value }),
        });
        const data = await res.json();
        setLookup(res.ok ? data : { found: false });
      } catch {
        setLookup(null);
      } finally {
        setLookupState("done");
      }
    }, 550);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [email]);

  function onAmount(v: string) {
    setAmount(v);
    setAmountCents(parseUSD(v));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!amountCents) {
      setError("Enter a valid amount greater than $0.00.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, toEmail: email.trim().toLowerCase(), fromAccountId: fromId, memo }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Transfer failed");
        return;
      }
      setReceipt({
        amount: amountCents,
        to: data.toEmail,
        name: data.toName,
        ref: data.reference,
        when: new Date().toLocaleString("en-US"),
        fromLabel: from?.label ?? "",
      });
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (receipt) {
    return (
      <Card className="overflow-hidden">
        <div className="bg-gradient-brand px-6 py-8 text-center text-white">
          <CircleCheck className="mx-auto h-12 w-12" />
          <p className="mt-3 text-[12px] uppercase tracking-[0.18em] text-white/70">Transfer sent</p>
          <p className="mt-1 font-display text-4xl font-bold">{fmtUSD(receipt.amount)}</p>
        </div>
        <div className="space-y-3 px-6 py-6">
          <div className="flex items-center justify-between text-[13.5px]">
            <span className="text-muted">To</span>
            <span className="font-semibold text-text">
              {receipt.name} · {receipt.to}
            </span>
          </div>
          <div className="flex items-center justify-between text-[13.5px]">
            <span className="text-muted">From</span>
            <span className="font-semibold text-text">{receipt.fromLabel}</span>
          </div>
          <div className="flex items-center justify-between text-[13.5px]">
            <span className="text-muted">Reference</span>
            <span className="font-mono text-[13px] text-text">{receipt.ref}</span>
          </div>
          <div className="flex items-center justify-between text-[13.5px]">
            <span className="text-muted">Posted</span>
            <span className="text-text">{receipt.when}</span>
          </div>
          <Alert tone="success" className="mt-2">
            Funds landed instantly. The recipient has been notified.
          </Alert>
          <Button
            variant="secondary"
            className="mt-2 w-full"
            onClick={() => {
              setReceipt(null);
              setAmount("");
              setAmountCents(null);
              setEmail("");
              setMemo("");
              setLookup(null);
            }}
          >
            Send another transfer
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert tone="error">{error}</Alert>}

        <div>
          <Label htmlFor="amount">Amount</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-bold text-muted">$</span>
            <Input
              id="amount"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => onAmount(e.target.value)}
              className="h-14 pl-9 font-display text-xl font-bold"
              required
            />
          </div>
          {amountCents !== null && from && amountCents > from.balance && (
            <p className="mt-1.5 text-[12px] font-medium text-danger">
              Exceeds available balance of {fmtUSD(from.balance)}.
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="from">From account</Label>
          <Select id="from" value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id} disabled={a.balance <= 0}>
                {a.label} — {fmtUSD(a.balance)}
                {a.balance <= 0 ? " (no funds)" : ""}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="recipient" hint="Nova customers only">Recipient email</Label>
          <Input
            id="recipient"
            type="email"
            placeholder="recipient@novabank.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {lookupState === "checking" && (
            <p className="mt-2 text-[12px] text-muted">Looking up recipient…</p>
          )}
          {lookup && lookupState === "done" && (
            <div
              className={cn(
                "mt-2.5 flex items-center gap-3 rounded-xl border px-3.5 py-2.5",
                lookup.found ? "border-emerald-500/30 bg-emerald-500/5" : "border-danger/30 bg-danger/5"
              )}
            >
              {lookup.found && lookup.name ? (
                <>
                  <Avatar text={initials(lookup.name.split(" ")[0] ?? "N", lookup.name.split(" ")[1] ?? "B")} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-text">{lookup.name}</p>
                    <p className="truncate text-[12px] text-muted">{lookup.email}</p>
                  </div>
                  <BadgeCheck className="h-5 w-5 shrink-0 text-success" />
                </>
              ) : (
                <p className="text-[13px] font-medium text-danger">
                  No Nova customer found with that email.
                </p>
              )}
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="memo" hint="Optional">Memo</Label>
          <Input id="memo" placeholder="What's it for? (e.g. Rent, dinner split)" value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={80} />
        </div>

        <div className="rounded-xl border border-border bg-surface-2/50 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
          Transfers between Nova customers post instantly and are free. Double-check the
          recipient email — transfers cannot be reversed once sent.
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={loading}
          disabled={!amountCents || !email || !lookup?.found || (from ? amountCents > from.balance : false)}
        >
          <Send className="h-4 w-4" /> Send {amountCents ? fmtUSD(amountCents) : "money"} <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
