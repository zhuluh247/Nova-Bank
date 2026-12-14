import Link from "next/link";
import { Phone, Mail, MessageSquareText, ShieldCheck, Clock } from "lucide-react";
import { Faq } from "@/components/faq";
import { SupportForm } from "@/components/support-form";
import { FdicBadge } from "@/components/logo";
import { BRAND } from "@/lib/constants";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Support — Nova Bank" };

const FAQ_ITEMS = [
  {
    q: "Is Nova Bank a real bank?",
    a: "Nova Bank is a product demonstration built to showcase a modern U.S. digital banking experience. Balances, transfers and cards in this environment are simulated end-to-end — no real money moves.",
  },
  {
    q: "How does the 4.50% APY savings work?",
    a: "In a full production build, the high-yield savings account accrues interest daily and pays monthly. In this demo you'll see simulated interest credits posted to savings accounts each month.",
  },
  {
    q: "Are my funds FDIC insured?",
    a: "Real Nova Bank deposits would be FDIC insured up to $250,000 per depositor. This demo displays the Member FDIC program marks to illustrate how the branding and disclosures would appear in production.",
  },
  {
    q: "How fast are P2P transfers?",
    a: "Transfers between Nova customers post instantly, 24/7, including weekends and holidays. Recipients receive a notification the moment funds land.",
  },
  {
    q: "How do I get a Nova debit card?",
    a: "Virtual Visa debit cards are issued by the Nova operations team once your identity is verified. You can reveal the full card details, copy the number and freeze the card instantly at any time.",
  },
  {
    q: "I noticed a transaction I don't recognize. What should I do?",
    a: "Freeze your card immediately from the Cards page, then open a support ticket with the transaction reference. In production this would route to our fraud team with a sub-four-hour response commitment.",
  },
];

export default async function SupportPage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-bg">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden>
              <rect width="64" height="64" rx="16" fill="#0B1220" />
              <circle cx="32" cy="32" r="9" fill="#06B6D4" />
              <ellipse cx="32" cy="32" rx="19" ry="8.5" fill="none" stroke="#7C3AED" strokeWidth="3" transform="rotate(-24 32 32)" />
              <circle cx="47" cy="24" r="3.4" fill="#22D3EE" />
            </svg>
            <span className="font-display text-lg font-semibold tracking-tight text-text">
              Nova<span className="text-gradient"> Bank</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link href={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login"} className="rounded-full border border-border bg-surface px-4 py-2 text-[13px] font-medium text-text transition-colors hover:bg-surface-2">
              {user ? "Open app" : "Sign in"}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {/* Hero */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-accent">
            <Clock className="h-3.5 w-3.5" /> U.S.-based support, 24 hours a day
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-bold tracking-tight text-text sm:text-5xl">
            We&apos;re here <span className="text-gradient">whenever</span> you need us.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
            Real humans, average wait under two minutes. Reach out about accounts, transfers,
            cards, statements or anything else on your mind.
          </p>
        </div>

        {/* Contact cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Phone, title: "24/7 phone line", body: BRAND.supportPhone, note: "Fastest for card freezes & fraud" },
            { icon: Mail, title: "Email", body: BRAND.supportEmail, note: "Replies within one business day" },
            { icon: MessageSquareText, title: "Secure ticket", body: "Use the form below", note: "Tracked end-to-end with a reply by email" },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand-soft text-accent">
                <c.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3.5 font-display text-[15px] font-semibold text-text">{c.title}</h3>
              <p className="mt-1 text-[13.5px] font-medium text-text">{c.body}</p>
              <p className="mt-1 text-[12px] text-muted">{c.note}</p>
            </div>
          ))}
        </div>

        {/* Security note */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <p className="text-[13px] leading-relaxed text-muted">
            <span className="font-semibold text-text">We will never ask</span> for your full card
            number, PIN or one-time code by phone, email or text. If someone does, hang up and
            call the official line above.
          </p>
        </div>

        {/* Form + FAQ */}
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <SupportForm
            defaultName={user ? `${user.firstName} ${user.lastName}` : ""}
            defaultEmail={user?.email ?? ""}
          />
          <div>
            <h2 className="font-display text-lg font-semibold text-text">Frequent questions</h2>
            <p className="mb-4 mt-1 text-[13.5px] text-muted">Answers to the things customers ask most.</p>
            <Faq items={FAQ_ITEMS.slice(1)} />
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 border-t border-border pt-8 text-center">
          <FdicBadge className="text-muted" />
          <p className="max-w-2xl text-left text-[11.5px] leading-relaxed text-muted/80">
            Nova Bank is a demonstration product. {BRAND.name}, {BRAND.website} — all balances,
            transactions and cards shown in this environment are simulated for demo purposes only.
          </p>
        </div>
      </main>
    </div>
  );
}
