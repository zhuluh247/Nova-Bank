"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui";

export function SupportStatusToggle({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const open = status === "OPEN";

  async function toggle() {
    setBusy(true);
    try {
      await fetch(`/api/admin/support/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: open ? "RESOLVED" : "OPEN" }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button size="sm" variant={open ? "success" : "secondary"} loading={busy} onClick={toggle}>
      {open ? "Mark resolved" : "Reopen"}
    </Button>
  );
}
