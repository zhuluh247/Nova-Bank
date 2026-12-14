"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Snowflake, Copy, Nfc } from "lucide-react";
import { fmtUSD } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { Switch } from "./ui";

export type CardView = {
  id: string;
  number: string;
  last4: string;
  holder: string;
  expMonth: number;
  expYear: number;
  cvv: string;
  status: string;
  dailyLimit: number;
  brand: string;
  accountLabel?: string;
};

export function VirtualCard({
  card,
  frozenLabel = "FROZEN",
  compact = false,
}: {
  card: CardView;
  frozenLabel?: string;
  compact?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const frozen = card.status === "FROZEN";
  const number = revealed ? card.number.replace(/(.{4})/g, "$1 ").trim() : `•••• •••• •••• ${card.last4}`;
  const exp = revealed
    ? `${String(card.expMonth).padStart(2, "0")}/${String(card.expYear).slice(-2)}`
    : "••/••";

  return (
    <div className={cn("relative overflow-hidden rounded-2xl p-5 text-white shadow-pop", compact ? "min-h-[190px]" : "min-h-[230px]")}>
      {/* art */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 via-indigo-600 to-violet-700" />
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-300/25 blur-2xl" />
      <div className="absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-fuchsia-500/25 blur-2xl" />
      <div className="absolute inset-0 bg-grid opacity-[0.06]" style={{ maskImage: "none" }} />

      {frozen && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 backdrop-blur-[3px]">
          <span className="rotate-[-8deg] rounded-lg border-2 border-white/70 px-4 py-1.5 font-display text-lg font-bold tracking-[0.3em] text-white/90">
            {frozenLabel}
          </span>
        </div>
      )}

      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display text-[15px] font-semibold tracking-wide">Nova Bank</span>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              {card.brand}
            </span>
          </div>
          <Nfc className="h-5 w-5 text-white/80" />
        </div>

        {/* chip */}
        <div className="my-3">
          <svg width="42" height="32" viewBox="0 0 42 32" aria-hidden>
            <rect x="1" y="1" width="40" height="30" rx="6" fill="#F5C64F" stroke="#D9A93C" />
            <path d="M1 11h12M1 21h12M29 11h12M29 21h12M13 1v30M29 1v30M13 11h16M13 21h16" stroke="#D9A93C" strokeWidth="1.4" fill="none" />
          </svg>
        </div>

        <div>
          <p className="font-mono text-[17px] font-medium tracking-[0.14em] sm:text-lg">{number}</p>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[9.5px] uppercase tracking-[0.18em] text-white/60">Card holder</p>
              <p className="truncate text-[13px] font-semibold uppercase tracking-wide">{card.holder}</p>
            </div>
            <div>
              <p className="text-[9.5px] uppercase tracking-[0.18em] text-white/60">Expires</p>
              <p className="text-[13px] font-semibold tracking-wide">{exp}</p>
            </div>
            {revealed && (
              <div>
                <p className="text-[9.5px] uppercase tracking-[0.18em] text-white/60">CVV</p>
                <p className="font-mono text-[13px] font-semibold">{card.cvv}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardControls({ card }: { card: CardView }) {
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const frozen = card.status === "FROZEN";

  async function toggleFreeze() {
    setBusy(true);
    try {
      await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: frozen ? "unfreeze" : "freeze" }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-[13px] font-medium text-text transition-colors hover:bg-surface-2"
        >
          {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {revealed ? "Hide details" : "Reveal details"}
        </button>
        <CopyButton
          value={revealed ? card.number : ""}
          label={revealed ? "Copy number" : "Copy ••••" + card.last4}
          className="h-9 rounded-full border border-border px-3.5 hover:bg-surface-2"
        />
        <button
          type="button"
          onClick={toggleFreeze}
          disabled={busy}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors disabled:opacity-60",
            frozen
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
              : "border-border bg-surface text-text hover:bg-surface-2"
          )}
        >
          <Snowflake className="h-4 w-4" />
          {frozen ? "Unfreeze card" : "Freeze card"}
        </button>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted">Daily limit</p>
          <p className="text-[13.5px] font-semibold text-text">{fmtUSD(card.dailyLimit)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-muted">Status</p>
          <p className={cn("text-[13.5px] font-semibold", frozen ? "text-danger" : "text-success")}>
            {frozen ? "Frozen" : "Active"}
          </p>
        </div>
      </div>
      <p className="text-[11.5px] leading-relaxed text-muted">
        Virtual card for {card.accountLabel ?? "your account"} — usable anywhere cards are accepted online. Freezing
        takes effect immediately in this demo.
      </p>
    </div>
  );
}

/** Read-only card for admin views. */
export function AdminCardRowActions({ cardId, frozen }: { cardId: string; frozen: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function toggle() {
    setBusy(true);
    try {
      await fetch(`/api/admin/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: frozen ? "unfreeze" : "freeze" }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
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
