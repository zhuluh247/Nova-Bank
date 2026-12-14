"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownCircle, ArrowUpCircle, CreditCard, Plus, ShieldOff, ShieldCheck, Snowflake, UserCog } from "lucide-react";
import { Alert, Button, Input, Label, Modal, Select, Textarea } from "./ui";
import { fmtUSD, parseUSD } from "@/lib/money";
import { ADMIN_ADJUST_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(url: string, body: unknown, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Action failed");
        return false;
      }
      after?.();
      router.refresh();
      return true;
    } catch {
      setError("Network error — please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy, error, setError };
}

// ---------- Balance adjust ----------

export function AdjustBalanceButton({
  userId,
  accountId,
  accountLabel,
  currentBalance,
  size = "sm",
}: {
  userId: string;
  accountId: string;
  accountLabel: string;
  currentBalance: number;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [category, setCategory] = useState<string>(ADMIN_ADJUST_CATEGORIES[0]);
  const { run, busy, error, setError } = useAction();

  const cents = parseUSD(amount);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!cents) {
      setError("Enter a valid amount greater than $0.00.");
      return;
    }
    const ok = await run(`/api/admin/users/${userId}/adjust`, {
      accountId,
      type,
      amountCents: cents,
      memo,
      category,
    });
    if (ok) {
      setOpen(false);
      setAmount("");
      setMemo("");
      setError(null);
    }
  }

  return (
    <>
      <Button variant="secondary" size={size} onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" /> Adjust balance
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Adjust ${accountLabel}`}>
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <div className="rounded-xl border border-border bg-surface-2/50 px-4 py-3">
            <p className="text-[11px] uppercase tracking-wide text-muted">Current balance</p>
            <p className="font-display text-lg font-bold">{fmtUSD(currentBalance)}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { v: "CREDIT", label: "Credit (add money)", icon: ArrowUpCircle },
                { v: "DEBIT", label: "Debit (remove money)", icon: ArrowDownCircle },
              ] as const
            ).map((t) => (
              <button
                key={t.v}
                type="button"
                onClick={() => setType(t.v)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-all",
                  type === t.v
                    ? t.v === "CREDIT"
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                    : "border-border text-muted hover:text-text"
                )}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>

          <div>
            <Label htmlFor="adj-amount">Amount (USD)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-muted">$</span>
              <Input id="adj-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pl-9 font-display text-lg font-bold" required />
            </div>
            {type === "DEBIT" && cents !== null && cents > currentBalance && (
              <p className="mt-1.5 text-[12px] font-medium text-danger">Exceeds available balance — debit will fail.</p>
            )}
          </div>

          <div>
            <Label htmlFor="adj-category">Category</Label>
            <Select id="adj-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {ADMIN_ADJUST_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="adj-memo" hint="Shown to the customer">Memo</Label>
            <Textarea id="adj-memo" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="e.g. Manual adjustment — good faith credit" maxLength={140} />
          </div>

          <Button type="submit" className="w-full" loading={busy} disabled={!cents}>
            {type === "CREDIT" ? "Credit" : "Debit"} {cents ? fmtUSD(cents) : "account"}
          </Button>
        </form>
      </Modal>
    </>
  );
}

// ---------- Issue card ----------

export function IssueCardButton({
  userId,
  accounts,
}: {
  userId: string;
  accounts: { id: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [limit, setLimit] = useState("2,500.00");
  const { run, busy, error, setError } = useAction();
  const cents = parseUSD(limit) ?? 250_000;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(`/api/admin/users/${userId}/cards`, {
      accountId,
      dailyLimitCents: cents,
    });
    if (ok) setOpen(false);
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <CreditCard className="h-3.5 w-3.5" /> Issue card
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Issue virtual Visa card">
        <form onSubmit={submit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <div>
            <Label htmlFor="card-account">Linked account</Label>
            <Select id="card-account" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="card-limit">Daily limit (USD)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-muted">$</span>
              <Input id="card-limit" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} className="pl-9" />
            </div>
          </div>
          <p className="rounded-xl border border-border bg-surface-2/50 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
            A Luhn-valid demo Visa number, expiry (4 years) and CVV are generated automatically.
            The customer is notified instantly and can reveal details from their Cards page.
          </p>
          <Button type="submit" className="w-full" loading={busy} disabled={!accountId}>
            Issue card
          </Button>
        </form>
      </Modal>
    </>
  );
}

// ---------- KYC / status / role ----------

export function KycButtons({ userId, kycStatus }: { userId: string; kycStatus: string }) {
  const { run, busy, error } = useAction();
  return (
    <div className="space-y-2">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        {kycStatus !== "VERIFIED" && (
          <Button
            size="sm"
            variant="success"
            loading={busy}
            onClick={() => run(`/api/admin/users/${userId}/kyc`, { action: "verify" })}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Mark verified
          </Button>
        )}
        {kycStatus !== "REJECTED" && (
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => run(`/api/admin/users/${userId}/kyc`, { action: "reject" })}
          >
            Reject
          </Button>
        )}
        {kycStatus !== "PENDING" && (
          <Button
            size="sm"
            variant="ghost"
            loading={busy}
            onClick={() => run(`/api/admin/users/${userId}/kyc`, { action: "reset" })}
          >
            Reset to pending
          </Button>
        )}
      </div>
    </div>
  );
}

export function UserStatusButton({ userId, status }: { userId: string; status: string }) {
  const { run, busy, error } = useAction();
  const frozen = status === "FROZEN";
  return (
    <div className="space-y-2">
      {error && <Alert tone="error">{error}</Alert>}
      <Button
        size="sm"
        variant={frozen ? "success" : "danger"}
        loading={busy}
        onClick={() => run(`/api/admin/users/${userId}/status`, { action: frozen ? "unfreeze" : "freeze" })}
      >
        <ShieldOff className="h-3.5 w-3.5" /> {frozen ? "Unfreeze account" : "Freeze account"}
      </Button>
    </div>
  );
}

export function RoleButton({ userId, role }: { userId: string; role: string }) {
  const { run, busy, error } = useAction();
  return (
    <div className="space-y-2">
      {error && <Alert tone="error">{error}</Alert>}
      <Button
        size="sm"
        variant="secondary"
        loading={busy}
        onClick={() => run(`/api/admin/users/${userId}/role`, { role: role === "ADMIN" ? "USER" : "ADMIN" })}
      >
        <UserCog className="h-3.5 w-3.5" /> {role === "ADMIN" ? "Demote to customer" : "Promote to admin"}
      </Button>
    </div>
  );
}

export function AccountFreezeButton({ accountId, status }: { accountId: string; status: string }) {
  const { run, busy } = useAction();
  const frozen = status === "FROZEN";
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => run(`/api/admin/accounts/${accountId}/status`, { action: frozen ? "unfreeze" : "freeze" })}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors disabled:opacity-60",
        frozen
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "border-border text-muted hover:text-text"
      )}
    >
      <Snowflake className="h-3.5 w-3.5" />
      {frozen ? "Unfreeze" : "Freeze"}
    </button>
  );
}
