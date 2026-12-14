"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Plus } from "lucide-react";
import { Alert, Avatar, Button, Input, Label, Modal, Select, Textarea } from "@/components/ui";
import { fmtUSD, parseUSD, initials } from "@/lib/money";
import { CATEGORY_KEYS, CATEGORY_META, ADMIN_ADJUST_CATEGORIES } from "@/lib/constants";

type LookupResult = {
  found: boolean;
  userId?: string;
  name?: string;
  email?: string;
  accounts?: { id: string; label: string; balance: number; status: string }[];
};

export function NewTransactionButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [lookupState, setLookupState] = useState<"idle" | "checking" | "done">("idle");
  const [accountId, setAccountId] = useState("");
  const [type, setType] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [category, setCategory] = useState<string>("ADJUSTMENT");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cents = parseUSD(amount);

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
        const res = await fetch("/api/admin/users/lookup", {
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
    }, 500);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [email]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!cents) {
      setError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, type, amountCents: cents, memo, category }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to post transaction");
        return;
      }
      setOpen(false);
      setAmount("");
      setMemo("");
      setEmail("");
      setLookup(null);
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  const selected = lookup?.accounts?.find((a) => a.id === accountId);

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" /> New transaction
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Post credit / debit" wide>
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}

          <div>
            <Label htmlFor="nt-email" hint="Find the customer first">Customer email</Label>
            <Input id="nt-email" type="email" placeholder="customer@novabank.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {lookupState === "checking" && <p className="mt-2 text-[12px] text-muted">Searching…</p>}
            {lookup && lookupState === "done" && (
              <div
                className={`mt-2.5 flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                  lookup.found ? "border-emerald-500/30 bg-emerald-500/5" : "border-danger/30 bg-danger/5"
                }`}
              >
                {lookup.found ? (
                  <>
                    <Avatar text={initials(lookup.name?.split(" ")[0] ?? "N", lookup.name?.split(" ")[1] ?? "B")} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-text">{lookup.name}</p>
                      <p className="truncate text-[12px] text-muted">{lookup.email}</p>
                    </div>
                    <BadgeCheck className="h-5 w-5 shrink-0 text-success" />
                  </>
                ) : (
                  <p className="text-[13px] font-medium text-danger">No customer found with that email.</p>
                )}
              </div>
            )}
          </div>

          {lookup?.found && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="nt-account">Account</Label>
                  <Select
                    id="nt-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    required
                  >
                    <option value="">Select account…</option>
                    {lookup.accounts?.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} — {fmtUSD(a.balance)} {a.status === "FROZEN" ? "(FROZEN)" : ""}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="nt-amount">Amount (USD)</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-muted">$</span>
                    <Input id="nt-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pl-9 font-display text-lg font-bold" required />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { v: "CREDIT", label: "Credit — money in" },
                    { v: "DEBIT", label: "Debit — money out" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setType(t.v)}
                    className={`rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-all ${
                      type === t.v
                        ? t.v === "CREDIT"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                        : "border-border text-muted hover:text-text"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="nt-category">Category</Label>
                  <Select id="nt-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {ADMIN_ADJUST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{CATEGORY_META[c].label}</option>
                    ))}
                    {["PAYROLL", "GROCERIES", "DINING", "TRANSPORT", "SHOPPING", "BILLS", "ENTERTAINMENT", "HEALTH", "TRAVEL", "TRANSFER", "P2P", "REFUND", "LOAN"].map((c) => (
                      <option key={c} value={c}>{CATEGORY_META[c].label}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="nt-memo" hint="Shown to customer">Memo</Label>
                  <Textarea id="nt-memo" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Description for the ledger entry" maxLength={140} className="min-h-11" style={{ minHeight: 44 }} />
                </div>
              </div>

              {selected && type === "DEBIT" && cents !== null && cents > selected.balance && (
                <Alert tone="warning">Debit exceeds available balance of {fmtUSD(selected.balance)} — it will fail.</Alert>
              )}

              <Button type="submit" className="w-full" loading={busy} disabled={!accountId || !cents}>
                Post {type === "CREDIT" ? "credit" : "debit"} of {cents ? fmtUSD(cents) : "$0.00"}
              </Button>
            </>
          )}
        </form>
      </Modal>
    </>
  );
}

export function ExportCsvButton({ query }: { query: string }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/transactions/export?${query}`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nova-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={download} loading={busy}>
      Export CSV
    </Button>
  );
}
