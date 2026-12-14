"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldOff } from "lucide-react";
import { Button } from "./ui";

export function SuspendedScreen({ firstName }: { firstName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-danger">
          <ShieldOff className="h-6 w-6" />
        </div>
        <h1 className="mt-3 font-display text-xl font-bold text-text">
          {firstName ? `${firstName}, your account is suspended` : "Account suspended"}
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          A Nova Bank administrator has suspended this account. Balances and history are
          preserved, but transfers, cards and profile changes are disabled while suspended.
        </p>
        <p className="mt-3 rounded-xl border border-border bg-surface-2/60 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
          Think this is a mistake? Contact support at{" "}
          <a href="/support" className="font-semibold text-accent hover:underline">
            our support page
          </a>{" "}
          or call 1-833-NOVA-BNK.
        </p>
        <Button variant="secondary" className="mt-5 w-full" onClick={signOut} loading={busy}>
          Sign out
        </Button>
      </div>
    </div>
  );
}
