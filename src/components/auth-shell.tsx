import Link from "next/link";
import { NovaMark } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function AuthShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-screen bg-bg">
      {/* Brand panel */}
      <aside className="relative hidden w-[44%] max-w-[560px] flex-col justify-between overflow-hidden bg-[#070B18] p-10 lg:flex">
        <div className="absolute -left-32 top-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <svg className="absolute -right-28 -top-28 h-[420px] w-[420px] animate-orbit opacity-40" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="1" />
          <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(124,58,237,0.35)" strokeWidth="1" />
          <circle cx="188" cy="100" r="5" fill="#22D3EE" />
          <circle cx="36" cy="100" r="3.5" fill="#A78BFA" />
        </svg>

        <div className="relative z-10 flex items-center gap-2.5">
          <NovaMark size={34} />
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            Nova<span className="text-gradient"> Bank</span>
          </span>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-3xl font-bold leading-tight text-white xl:text-4xl">
            Banking at <span className="text-gradient">light speed.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
            No-fee everyday checking, 4.50% APY high-yield savings, instant P2P payments and
            insights that actually make sense — all FDIC insured up to $250,000.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              ["4.50%", "Savings APY"],
              ["$0", "Monthly fees"],
              ["$250K", "FDIC insured"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 backdrop-blur-sm">
                <p className="font-display text-lg font-bold text-white">{v}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-[11.5px] leading-relaxed text-slate-500">
            Member FDIC. Equal Housing Lender. Nova Bank is a demonstration product — accounts,
            balances and cards shown in this environment are simulated.
          </p>
        </div>
      </aside>

      {/* Form side */}
      <main className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-end px-5 pt-5">
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="rounded-full border border-border px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:text-text">
              Back to home
            </Link>
          </div>
        </div>
        <div className={`flex flex-1 items-center justify-center px-5 pb-10 ${wide ? "" : "sm:px-8"}`}>
          <div className={`w-full ${wide ? "max-w-md" : "max-w-[420px]"}`}>{children}</div>
        </div>
      </main>
    </div>
  );
}
