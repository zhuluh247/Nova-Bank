// Nova Bank — shared brand, category and limit constants.

export const BRAND = {
  name: "Nova Bank",
  tagline: "Banking at light speed.",
  supportPhone: "1-833-NOVA-BNK (1-833-668-2265)",
  supportEmail: "support@novabank.example",
  routingNumber: "084106768",
  savingsApy: "4.50%",
  fdicLimit: "$250,000",
  website: "novabank.example",
};

export const WELCOME_BONUS_CENTS = 15_000; // $150.00
export const MAX_TXN_CENTS = 100_000_000; // $1,000,000.00 cap per movement

export const CARD_DAILY_LIMIT_DEFAULT_CENTS = 250_000; // $2,500.00
export const LOAN_MIN_CENTS = 100_000; // $1,000
export const LOAN_MAX_CENTS = 5_000_000; // $50,000
export const LOAN_TERMS = [12, 24, 36, 48] as const;
export const LOAN_DEFAULT_APR_BPS = 890; // 8.90%

export type CategoryMeta = { label: string; color: string };

export const CATEGORY_META: Record<string, CategoryMeta> = {
  PAYROLL: { label: "Payroll", color: "#10B981" },
  GROCERIES: { label: "Groceries", color: "#84CC16" },
  DINING: { label: "Dining", color: "#F59E0B" },
  TRANSPORT: { label: "Transport", color: "#06B6D4" },
  SHOPPING: { label: "Shopping", color: "#EC4899" },
  BILLS: { label: "Bills & Utilities", color: "#8B5CF6" },
  ENTERTAINMENT: { label: "Entertainment", color: "#F43F5E" },
  HEALTH: { label: "Health & Fitness", color: "#14B8A6" },
  TRAVEL: { label: "Travel", color: "#3B82F6" },
  TRANSFER: { label: "Transfer", color: "#6366F1" },
  P2P: { label: "P2P Transfer", color: "#22D3EE" },
  DEPOSIT: { label: "Deposit", color: "#22C55E" },
  WITHDRAWAL: { label: "Withdrawal", color: "#A855F7" },
  INTEREST: { label: "Interest", color: "#4ADE80" },
  FEE: { label: "Fee", color: "#94A3B8" },
  REFUND: { label: "Refund", color: "#2DD4BF" },
  LOAN: { label: "Loan", color: "#F97316" },
  ADJUSTMENT: { label: "Adjustment", color: "#64748B" },
};

export const CATEGORY_KEYS = Object.keys(CATEGORY_META);

/** Categories that count as everyday spending (used in insights). */
export const SPEND_CATEGORIES = [
  "GROCERIES",
  "DINING",
  "TRANSPORT",
  "SHOPPING",
  "BILLS",
  "ENTERTAINMENT",
  "HEALTH",
  "TRAVEL",
  "WITHDRAWAL",
  "FEE",
];

export const ADMIN_ADJUST_CATEGORIES = [
  "ADJUSTMENT",
  "DEPOSIT",
  "WITHDRAWAL",
  "FEE",
  "INTEREST",
  "REFUND",
] as const;
