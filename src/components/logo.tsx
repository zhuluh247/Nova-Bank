import Link from "next/link";

export function NovaMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="nova-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#06B6D4" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0B1220" />
      <circle cx="32" cy="32" r="9" fill="url(#nova-g)" />
      <ellipse
        cx="32"
        cy="32"
        rx="19"
        ry="8.5"
        fill="none"
        stroke="url(#nova-g)"
        strokeWidth="3"
        transform="rotate(-24 32 32)"
      />
      <circle cx="47" cy="24" r="3.4" fill="#22D3EE" />
    </svg>
  );
}

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="Nova Bank home">
      <NovaMark size={compact ? 30 : 34} />
      <span className="font-display text-lg font-semibold tracking-tight text-text">
        Nova<span className="text-gradient"> Bank</span>
      </span>
    </Link>
  );
}

/** "Member FDIC" trust badge used in footers and sidebars. */
export function FdicBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 ${className}`}
      title="Member FDIC"
    >
      <span className="flex h-6 w-8 items-center justify-center rounded-sm border-[1.5px] border-current font-display text-[10px] font-bold tracking-wide">
        FDIC
      </span>
      <span className="text-[11px] font-medium leading-tight opacity-80">
        Member
        <br />
        FDIC
      </span>
    </span>
  );
}

/** Equal Housing Lender badge. */
export function EhlBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 ${className}`}
      title="Equal Housing Lender"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 10.5 12 4l9 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5.5 10v9h13v-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 14.5h6M9 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="text-[11px] font-medium leading-tight opacity-80">
        Equal
        <br />
        Housing Lender
      </span>
    </span>
  );
}
