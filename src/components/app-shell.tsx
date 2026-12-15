"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CreditCard,
  FileText,
  Gavel,
  HandCoins,
  Home,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Receipt,
  Send,
  CircleUser,
  Users,
  X,
} from "lucide-react";
import { Logo, NovaMark } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { NotificationBell } from "./notification-bell";
import { Avatar } from "./ui";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/money";

export type ShellUser = {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
};

const USER_NAV = [
  { href: "/dashboard", label: "Overview", icon: Home },
  { href: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { href: "/dashboard/transfer", label: "Send money", icon: Send },
  { href: "/dashboard/wire", label: "Wire transfer", icon: Landmark },
  { href: "/dashboard/insights", label: "Insights", icon: LayoutDashboard },
  { href: "/dashboard/statements", label: "Statements", icon: FileText },
  { href: "/dashboard/cards", label: "Cards", icon: CreditCard },
  { href: "/dashboard/loans", label: "Loans", icon: HandCoins },
  { href: "/dashboard/profile", label: "Profile", icon: CircleUser },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/admin/cards", label: "Cards", icon: CreditCard },
  { href: "/admin/loans", label: "Loans", icon: Gavel },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/transactions", label: "Activity", icon: Receipt },
  { href: "/dashboard/transfer", label: "Send", icon: Send, primary: true },
  { href: "/dashboard/cards", label: "Cards", icon: CreditCard },
  { href: "/dashboard/profile", label: "Profile", icon: CircleUser },
];

function NavLinks({ items, pathname, onNavigate }: { items: typeof USER_NAV; pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all",
              active
                ? "bg-gradient-brand-soft text-text shadow-[inset_0_0_0_1px_var(--border)]"
                : "text-muted hover:bg-surface-2 hover:text-text"
            )}
          >
            <Icon className={cn("h-[17px] w-[17px]", active && "text-accent")} />
            {item.label}
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gradient-brand" />}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <Link
        href="/support"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
      >
        <LifeBuoy className="h-[17px] w-[17px]" /> Support
      </Link>
    </div>
  );
}

export function AppShell({
  user,
  unread = 0,
  variant,
  children,
}: {
  user: ShellUser;
  unread?: number;
  variant: "user" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const nav = variant === "user" ? USER_NAV : ADMIN_NAV;

  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col justify-between overflow-y-auto border-r border-border bg-surface px-4 py-5 lg:flex">
        <div>
          <div className="px-1.5 pb-5">
            <Logo href={variant === "user" ? "/dashboard" : "/admin"} />
          </div>
          <p className="px-3.5 pb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted/70">
            {variant === "user" ? "Personal banking" : "Administration"}
          </p>
          <NavLinks items={nav} pathname={pathname} />
        </div>
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[270px] animate-fade-up overflow-y-auto border-r border-border bg-surface px-4 py-5">
            <div className="flex items-center justify-between pb-5">
              <Logo href={variant === "user" ? "/dashboard" : "/admin"} />
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-2">
                <X className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              </button>
            </div>
            <p className="px-3.5 pb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted/70">
              {variant === "user" ? "Personal banking" : "Administration"}
            </p>
            <NavLinks items={nav} pathname={pathname} onNavigate={() => setDrawer(false)} />
            <div className="pt-4">
              <SidebarFooter onNavigate={() => setDrawer(false)} />
              <button
                onClick={signOut}
                className="mt-3 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium text-danger"
              >
                <LogOut className="h-[17px] w-[17px]" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted hover:text-text lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
            </button>
            <div className="lg:hidden">
              <NovaMark size={30} />
            </div>
            <span className="hidden font-display text-[13px] font-semibold uppercase tracking-[0.16em] text-muted lg:block">
              {variant === "user" ? "Nova Bank — Personal" : "Nova Bank — Admin Console"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {variant === "user" && <NotificationBell initialUnread={unread} />}
            <ThemeToggle />
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 transition-colors hover:bg-surface-2"
                aria-label="Account menu"
              >
                <Avatar text={initials(user.firstName, user.lastName)} size={30} />
                <span className="hidden max-w-[140px] truncate text-[13px] font-semibold text-text sm:block">
                  {user.firstName}
                </span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-40 mt-2 w-60 animate-fade-up overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
                  <div className="border-b border-border px-4 py-3">
                    <p className="truncate text-[13.5px] font-semibold text-text">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="truncate text-[12px] text-muted">{user.email}</p>
                  </div>
                  {variant === "user" && (
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-text hover:bg-surface-2"
                    >
                      <CircleUser className="h-4 w-4 text-muted" /> My profile
                    </Link>
                  )}
                  <Link
                    href="/support"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-text hover:bg-surface-2"
                  >
                    <LifeBuoy className="h-4 w-4 text-muted" /> Contact support
                  </Link>
                  <button
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 border-t border-border px-4 py-2.5 text-[13px] font-medium text-danger hover:bg-surface-2"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10">{children}</main>
      </div>

      {/* Mobile bottom tabs (user only) */}
      {variant === "user" && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-stretch justify-around px-2 py-1.5">
            {MOBILE_TABS.map((tab) => {
              const active = pathname === tab.href;
              const Icon = tab.icon;
              if (tab.primary) {
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className="relative -top-2 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-brand text-white shadow-[0_10px_24px_-6px_rgba(124,58,237,0.6)]"
                    aria-label={tab.label}
                  >
                    <Icon className="h-5 w-5" />
                  </Link>
                );
              }
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "flex min-w-14 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors",
                    active ? "text-accent" : "text-muted"
                  )}
                >
                  <Icon className="h-[19px] w-[19px]" />
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
