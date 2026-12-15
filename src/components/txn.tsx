import {
  ArrowLeftRight,
  Banknote,
  Car,
  Clapperboard,
  HandCoins,
  HeartPulse,
  Landmark,
  Minus,
  Percent,
  PiggyBank,
  Plane,
  Receipt,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Users,
  Utensils,
} from "lucide-react";
import { CATEGORY_META } from "@/lib/constants";
import { fmtUSD, fmtDateTime } from "@/lib/money";
import { cn } from "@/lib/utils";

export type TxnLike = {
  id: string;
  type: string;
  category: string;
  amount: number;
  description: string;
  reference: string;
  status: string;
  balanceAfter?: number;
  createdAt: Date | string;
};

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  PAYROLL: Banknote,
  GROCERIES: ShoppingCart,
  DINING: Utensils,
  TRANSPORT: Car,
  SHOPPING: ShoppingBag,
  BILLS: Receipt,
  ENTERTAINMENT: Clapperboard,
  HEALTH: HeartPulse,
  TRAVEL: Plane,
  TRANSFER: ArrowLeftRight,
  P2P: Users,
  WIRE: Landmark,
  DEPOSIT: PiggyBank,
  WITHDRAWAL: Banknote,
  INTEREST: Percent,
  FEE: Minus,
  REFUND: RotateCcw,
  LOAN: HandCoins,
  ADJUSTMENT: SlidersHorizontal,
};

export function TxnIcon({ category, size = 40 }: { category: string; size?: number }) {
  const Icon = ICONS[category] ?? Banknote;
  const color = CATEGORY_META[category]?.color ?? "#64748B";
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: `${color}1A`, color }}
    >
      <Icon className="h-[45%] w-[45%]" />
    </span>
  );
}

export function TxnRow({
  txn,
  showBalance = false,
  accountLabel,
  expandedDetails = true,
}: {
  txn: TxnLike;
  showBalance?: boolean;
  accountLabel?: string;
  expandedDetails?: boolean;
}) {
  const credit = txn.type === "CREDIT";
  const meta = CATEGORY_META[txn.category];
  const date = typeof txn.createdAt === "string" ? new Date(txn.createdAt) : txn.createdAt;
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
      <TxnIcon category={txn.category} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[14px] font-semibold text-text">{txn.description}</p>
          {txn.status !== "COMPLETED" && (
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
              {txn.status}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-[12.5px] text-muted">
          {meta?.label ?? txn.category}
          {accountLabel ? ` • ${accountLabel}` : ""}
          {expandedDetails ? ` • ${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : ""}
        </p>
        {expandedDetails && (
          <p className="mt-0.5 text-[11px] text-muted/70">{txn.reference}</p>
        )}
      </div>
      <div className="text-right">
        <p className={cn("text-[14px] font-bold tabular-nums", credit ? "text-success" : "text-text")}>
          {credit ? "+" : "−"}
          {fmtUSD(txn.amount).replace("-", "")}
        </p>
        {showBalance && txn.balanceAfter !== undefined && (
          <p className="text-[11.5px] tabular-nums text-muted">Bal {fmtUSD(txn.balanceAfter)}</p>
        )}
      </div>
    </div>
  );
}

export function TxnList({
  txns,
  showBalance = false,
  accountLabels,
}: {
  txns: TxnLike[];
  showBalance?: boolean;
  accountLabels?: Record<string, string>;
}) {
  if (txns.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-sm text-muted">
        No transactions yet. Posted activity will appear here.
      </div>
    );
  }
  const withAccount = txns.map((t) => ({ ...t, _acc: accountLabels?.[(t as TxnLike & { accountId?: string }).accountId ?? ""] }));
  return (
    <div className="divide-y divide-border">
      {withAccount.map((t) => (
        <TxnRow key={t.id} txn={t} showBalance={showBalance} accountLabel={t._acc} />
      ))}
    </div>
  );
}

/** Groups transactions by calendar day for statement-style lists. */
export function groupByDay(txns: TxnLike[]): { label: string; items: TxnLike[] }[] {
  const map = new Map<string, TxnLike[]>();
  for (const t of txns) {
    const d = typeof t.createdAt === "string" ? new Date(t.createdAt) : t.createdAt;
    const key = d.toISOString().slice(0, 10);
    const arr = map.get(key) ?? [];
    arr.push(t);
    map.set(key, arr);
  }
  return Array.from(map.entries()).map(([key, items]) => {
    const d = new Date(key + "T12:00:00");
    return {
      label: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
      items,
    };
  });
}

export function TxnDetails({ txn }: { txn: TxnLike }) {
  return (
    <p className="px-5 pb-3 text-[11px] text-muted/70">
      {txn.reference} • {fmtDateTime(txn.createdAt)}
    </p>
  );
}
