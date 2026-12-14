import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CreditCard,
  FileText,
  Landmark,
  Lock,
  Send,
  ShieldCheck,
  Smartphone,
  Snowflake,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Faq } from "@/components/faq";
import { Reveal } from "@/components/reveal";
import { ThemeToggle } from "@/components/theme-toggle";
import { FdicBadge, EhlBadge } from "@/components/logo";
import type { LucideIcon } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Nova Bank — Banking at light speed" };

const FEATURES = [
  {
    icon: Landmark,
    title: "Everyday checking",
    body: "No monthly fees, no minimums, no gotchas. Get paid up to two days early with direct deposit.",
  },
  {
    icon: TrendingUp,
    title: "4.50% APY savings",
    body: "A high-yield savings account that actually earns. Interest posts monthly, compounded daily.",
  },
  {
    icon: Send,
    title: "Instant P2P transfers",
    body: "Send money to any Nova customer by email in seconds — free, 24/7, with memos and receipts.",
  },
  {
    icon: CreditCard,
    title: "Virtual Visa cards",
    body: "Shop online instantly with virtual cards. Reveal details, copy numbers and freeze in one tap.",
  },
  {
    icon: FileText,
    title: "Statements & insights",
    body: "Monthly statements you can print or save, plus spending analytics that categorize themselves.",
  },
  {
    icon: ShieldCheck,
    title: "Bank-grade security",
    body: "Two-step verification on every sign-in, real-time alerts, and instant card freeze controls.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is Nova Bank a real bank?",
    a: "Nova Bank is a product demonstration that showcases a complete U.S. digital banking experience — sign-up, two-step verification, checking and savings accounts, transfers, cards, statements and an operations console. Balances are simulated; no real money moves.",
  },
  {
    q: "How does the 4.50% APY work?",
    a: "The high-yield savings account earns 4.50% annual percentage yield, compounded daily and paid monthly. There are no tiers or lock-ups — your full balance earns the advertised rate.",
  },
  {
    q: "Are deposits FDIC insured?",
    a: "In production, deposits at Nova Bank would be FDIC insured up to $250,000 per depositor. This demo displays Member FDIC marks to illustrate the program as it would appear live.",
  },
  {
    q: "How fast are transfers between Nova customers?",
    a: "Instantly — 24/7 including weekends and holidays. Transfers to customers at other banks follow standard ACH timing of 1–3 business days.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. No monthly fees, no overdraft fees, no minimum balance requirements and no fees on standard transfers.",
  },
  {
    q: "How do I open an account?",
    a: "Tap 'Open your account', provide your details, choose a strong password and verify the 6-digit code. You'll get a checking account, a savings account and a $150 welcome deposit in about two minutes.",
  },
];

function PhoneMockup() {
  return (
    <div className="relative mx-auto w-[300px] animate-float sm:w-[320px]">
      <div className="rounded-[2.6rem] border-[10px] border-[#0B1220] bg-[#0B1220] shadow-[0_40px_80px_-24px_rgba(11,18,32,0.55)]">
        <div className="relative overflow-hidden rounded-[2rem] bg-surface">
          <div className="flex items-center justify-between bg-[#0B1220] px-6 pb-2 pt-3">
            <span className="h-1.5 w-16 rounded-full bg-white/20" />
            <span className="h-1.5 w-10 rounded-full bg-white/20" />
          </div>
          <div className="bg-gradient-brand px-5 pb-16 pt-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-white/70">Good afternoon,</p>
                <p className="font-display text-[15px] font-semibold">Ava Thompson</p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[11px] font-bold">AT</span>
            </div>
            <p className="mt-6 text-[11px] uppercase tracking-widest text-white/60">Total balance</p>
            <p className="font-display text-[34px] font-bold tracking-tight">$21,406.18</p>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-white/80">
              <TrendingUp className="h-3.5 w-3.5" /> +$1,284.50 this month
            </div>
          </div>
          <div className="-mt-10 px-4 pb-6">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-text">Spending · December</p>
                <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-600 dark:text-cyan-400">-18% vs Nov</span>
              </div>
              <div className="mt-3 flex h-16 items-end gap-2">
                {[35, 52, 40, 68, 45, 58, 30, 62, 48, 72, 40, 55].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md bg-gradient-to-t from-violet-600/60 to-cyan-400/80"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <div className="mt-4 space-y-2.5">
                {[
                  ["Whole Foods Market", "−$86.42", "🛒"],
                  ["ACME Corp Payroll", "+$4,250.00", "💰"],
                  ["Sunset Ridge Rent", "−$1,850.00", "🏠"],
                ].map(([label, amt, emoji]) => (
                  <div key={label} className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-[12px]">{emoji}</span>
                    <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-text">{label}</span>
                    <span className={`text-[12px] font-bold tabular-nums ${amt.startsWith("+") ? "text-emerald-500" : "text-text"}`}>{amt}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  [Send, "Send"],
                  [Smartphone, "Top up"],
                  [Snowflake, "Freeze"],
                ] as [LucideIcon, string][]
              ).map(([Icon, label]) => (
                <div key={label} className="flex flex-col items-center gap-1 rounded-xl border border-border bg-surface py-2.5">
                  <Icon className="h-4 w-4 text-accent" />
                  <span className="text-[10px] font-medium text-muted">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const user = await getSessionUser();
  const appHref = user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login";

  return (
    <div className="min-h-screen bg-bg text-text">
      {/* ---------- Nav ---------- */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden>
              <defs>
                <linearGradient id="nav-g" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#06B6D4" />
                  <stop offset="1" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="16" fill="#0B1220" />
              <circle cx="32" cy="32" r="9" fill="url(#nav-g)" />
              <ellipse cx="32" cy="32" rx="19" ry="8.5" fill="none" stroke="url(#nav-g)" strokeWidth="3" transform="rotate(-24 32 32)" />
              <circle cx="47" cy="24" r="3.4" fill="#22D3EE" />
            </svg>
            <span className="font-display text-lg font-semibold tracking-tight">
              Nova<span className="text-gradient"> Bank</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-muted md:flex">
            <a href="#features" className="transition-colors hover:text-text">Features</a>
            <a href="#rates" className="transition-colors hover:text-text">Rates</a>
            <a href="#security" className="transition-colors hover:text-text">Security</a>
            <a href="#faq" className="transition-colors hover:text-text">FAQ</a>
            <Link href="/support" className="transition-colors hover:text-text">Support</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link
                href={appHref}
                className="inline-flex h-9 items-center rounded-full bg-gradient-brand px-4 text-[13px] font-semibold text-white"
              >
                Open app
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden h-9 items-center rounded-full border border-border px-4 text-[13px] font-semibold text-text transition-colors hover:bg-surface-2 sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center rounded-full bg-gradient-brand px-4 text-[13px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(124,58,237,0.55)] transition-all hover:brightness-110"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid" />
        <div className="absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute -right-40 top-40 h-[420px] w-[420px] rounded-full bg-violet-600/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-8 lg:pt-24">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-accent">
              <Sparkles className="h-3.5 w-3.5" /> Now open for accounts
            </span>
            <h1 className="mt-5 font-display text-[42px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Banking at
              <br />
              <span className="text-gradient">light speed.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-muted sm:text-[17px]">
              No-fee everyday checking, high-yield savings at {BRAND.savingsApy} APY, instant
              person-to-person payments and virtual cards — wrapped in an experience that feels
              effortless. FDIC insured up to {BRAND.fdicLimit}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-7 text-[15px] font-semibold text-white shadow-[0_12px_32px_-10px_rgba(124,58,237,0.65)] transition-all hover:brightness-110"
              >
                Open your account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={appHref}
                className="inline-flex h-12 items-center rounded-full border border-border bg-surface px-7 text-[15px] font-semibold text-text transition-colors hover:bg-surface-2"
              >
                Sign in
              </Link>
            </div>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                [BRAND.savingsApy, "Savings APY"],
                ["$0", "Monthly fees"],
                ["2 min", "To open"],
              ].map(([v, l]) => (
                <div key={l}>
                  <p className="font-display text-2xl font-bold text-text">{v}</p>
                  <p className="mt-0.5 text-[12px] text-muted">{l}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={150}>
            <PhoneMockup />
          </Reveal>
        </div>
      </section>

      {/* ---------- Trust strip ---------- */}
      <section className="border-y border-border bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 py-5 sm:px-6">
          {(
            [
              [ShieldCheck, `FDIC insured up to ${BRAND.fdicLimit}`],
              [Lock, "256-bit AES encryption"],
              [Zap, "Instant transfers, 24/7"],
              [Landmark, "U.S.-based support"],
            ] as [LucideIcon, string][]
          ).map(([Icon, label]) => (
            <span key={label} className="inline-flex items-center gap-2 text-[12.5px] font-medium text-muted">
              <Icon className="h-4 w-4 text-accent" />
              {label}
            </span>
          ))}
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Everything your money <span className="text-gradient">actually needs.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            One app for spending, saving, sending and seeing — no fine-print gymnastics required.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 60}>
              <div className="group h-full rounded-2xl border border-border bg-surface p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-pop">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-brand-soft text-accent transition-transform duration-300 group-hover:scale-110">
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-semibold">{f.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Accounts / rates ---------- */}
      <section id="rates" className="border-y border-border bg-surface/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Two accounts. <span className="text-gradient">Zero fees.</span>
            </h2>
            <p className="mt-4 text-[15px] text-muted">
              Every Nova customer gets both — plus a $150 welcome deposit to get started.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <Reveal>
              <div className="relative h-full overflow-hidden rounded-3xl border border-border bg-surface p-7 shadow-card">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-400/15 blur-2xl" />
                <span className="inline-flex rounded-full bg-cyan-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                  Everyday Checking
                </span>
                <p className="mt-4 font-display text-5xl font-bold tracking-tight">$0<span className="text-lg font-semibold text-muted">/mo</span></p>
                <ul className="mt-6 space-y-3">
                  {[
                    "No minimum balance, ever",
                    "Get direct deposit up to 2 days early",
                    "Free virtual Visa debit card",
                    "Fee-free withdrawals at 55,000+ ATMs",
                  ].map((li) => (
                    <li key={li} className="flex items-start gap-2.5 text-[13.5px] text-muted">
                      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5 5 9l4.5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </span>
                      {li}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full border border-border text-[14px] font-semibold transition-colors hover:bg-surface-2">
                  Open checking
                </Link>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="relative h-full overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-600/10 via-surface to-cyan-500/10 p-7 shadow-card">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/20 blur-2xl" />
                <span className="inline-flex rounded-full bg-violet-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  High-Yield Savings
                </span>
                <p className="mt-4 font-display text-5xl font-bold tracking-tight">
                  {BRAND.savingsApy}
                  <span className="text-lg font-semibold text-muted"> APY</span>
                </p>
                <ul className="mt-6 space-y-3">
                  {[
                    "Interest compounded daily, paid monthly",
                    "No lock-ups — withdraw anytime",
                    "Automatic round-up savings",
                    "FDIC insured to $250,000 per depositor",
                  ].map((li) => (
                    <li key={li} className="flex items-start gap-2.5 text-[13.5px] text-muted">
                      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5 5 9l4.5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </span>
                      {li}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-brand text-[14px] font-semibold text-white transition-all hover:brightness-110">
                  Start earning
                </Link>
              </div>
            </Reveal>
          </div>
          <p className="mt-6 text-center text-[11.5px] text-muted/80">
            APY = Annual Percentage Yield. Rate shown is a demonstration rate for this environment.
          </p>
        </div>
      </section>

      {/* ---------- P2P banner ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Reveal>
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Send money in <span className="text-gradient">seconds,</span> not days.
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
                Pay anyone with a Nova account using just their email. Memos, instant
                notifications and a receipt for every transfer — the way person-to-person
                payments should work.
              </p>
              <div className="mt-8 space-y-3">
                {[
                  "Search by email — we confirm the recipient before money moves",
                  "Instant posting, 24/7, with real-time notifications",
                  "Every transfer gets a reference number and receipt",
                ].map((li) => (
                  <div key={li} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-[13.5px] text-muted">
                    <Zap className="h-4 w-4 shrink-0 text-accent" />
                    {li}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
              <div className="space-y-4">
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-surface-2 px-4 py-3">
                    <p className="text-[11px] font-semibold text-muted">You → alex@novabank.com</p>
                    <p className="mt-1 text-[14px] font-semibold text-text">$120.00</p>
                    <p className="text-[12px] text-muted">Dinner split 🍜</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-gradient-brand px-4 py-3 text-white">
                    <p className="text-[11px] text-white/70">Received from ava@novabank.com</p>
                    <p className="mt-1 text-[14px] font-semibold">$85.00</p>
                    <p className="text-[12px] text-white/80">Concert tickets 🎟️</p>
                  </div>
                </div>
                <div className="rounded-xl border border-dashed border-border px-4 py-3 text-center text-[12px] text-muted">
                  Transfers post instantly — average time to land: 1.2s
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Security ---------- */}
      <section id="security" className="border-y border-border bg-surface/50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <div className="relative mx-auto flex h-72 w-72 items-center justify-center">
              <div className="absolute inset-0 animate-orbit">
                <div className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.8)]" />
              </div>
              <div className="absolute inset-6 animate-orbit" style={{ animationDirection: "reverse", animationDuration: "20s" }}>
                <div className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-violet-500 shadow-[0_0_24px_rgba(139,92,246,0.8)]" />
              </div>
              <div className="absolute inset-0 rounded-full border border-border" />
              <div className="absolute inset-6 rounded-full border border-border" />
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-brand shadow-[0_20px_60px_-16px_rgba(124,58,237,0.7)]">
                <Lock className="h-11 w-11 text-white" />
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Security that works <span className="text-gradient">while you sleep.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Every sign-in is protected by two-step verification. Every movement is monitored.
              And when something looks wrong, you&apos;re one tap away from locking everything down.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {(
                [
                  [ShieldCheck, "Two-step verification", "A 6-digit code on every sign-in, no exceptions."],
                  [Snowflake, "Instant card freeze", "Lock a lost card the moment you notice."],
                  [Banknote, "Real-time alerts", "Notifications for every credit, debit and transfer."],
                  [Lock, "Encrypted end-to-end", "Session tokens signed and httpOnly — never exposed."],
                ] as [LucideIcon, string, string][]
              ).map(([Icon, title, body]) => (
                <div key={title} className="rounded-2xl border border-border bg-surface p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-brand-soft text-accent">
                    <Icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
                  </span>
                  <h3 className="mt-3 text-[14px] font-semibold">{title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Questions, <span className="text-gradient">answered.</span>
          </h2>
        </Reveal>
        <Reveal delay={100} className="mt-10">
          <Faq items={FAQ_ITEMS} />
        </Reveal>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-brand px-8 py-14 text-center text-white sm:px-14">
            <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-black/15 blur-2xl" />
            <h2 className="relative font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Open your Nova account in minutes.
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-[15px] text-white/85">
              Checking, savings and a $150 welcome deposit — with two-step verification from day one.
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-bold text-[#4C1D95] transition-transform hover:scale-[1.03]"
              >
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-full border border-white/40 px-7 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                I already bank here
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 md:grid-cols-4">
            <div>
              <span className="inline-flex items-center gap-2.5">
                <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
                  <rect width="64" height="64" rx="16" fill="#0B1220" />
                  <circle cx="32" cy="32" r="9" fill="#06B6D4" />
                  <ellipse cx="32" cy="32" rx="19" ry="8.5" fill="none" stroke="#7C3AED" strokeWidth="3" transform="rotate(-24 32 32)" />
                  <circle cx="47" cy="24" r="3.4" fill="#22D3EE" />
                </svg>
                <span className="font-display text-[16px] font-semibold">Nova Bank</span>
              </span>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
                Banking at light speed. A next-generation U.S. digital bank experience.
              </p>
              <div className="mt-4 flex gap-2">
                <FdicBadge className="text-muted" />
                <EhlBadge className="text-muted" />
              </div>
            </div>
            {[
              ["Product", [["Everyday checking", "#rates"], ["High-yield savings", "#rates"], ["Virtual cards", "#features"], ["Insights", "#features"]]],
              ["Company", [["Support", "/support"], ["FAQ", "#faq"], ["Security", "#security"]]],
              ["Account", [["Sign in", "/login"], ["Open an account", "/register"], ["Two-step verification", "#security"]]],
            ].map(([title, links]: unknown[]) => (
              <div key={title as string}>
                <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted/70">{title as string}</h3>
                <ul className="mt-4 space-y-2.5">
                  {(links as [string, string][]).map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className="text-[13px] text-muted transition-colors hover:text-text">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div id="fdic-note" className="mt-10 border-t border-border pt-6">
            <p className="text-[11px] leading-relaxed text-muted/80">
              Banking products and services shown on this site are part of a demonstration
              environment. Nova Bank is not a chartered bank; deposits are not real and no actual
              banking services are provided. In a production deployment, Nova Bank would be a
              member of the Federal Deposit Insurance Corporation (FDIC) and deposits would be
              FDIC-insured up to $250,000 per depositor, per ownership category. Equal Housing
              Lender. The 4.50% APY is a demonstration rate. Routing number {BRAND.routingNumber} is fictional
              and provided for UI demonstration only.
            </p>
            <p className="mt-3 text-[11px] text-muted/70">
              © {new Date().getFullYear()} Nova Bank (demo). Built with Next.js. All balances simulated.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
