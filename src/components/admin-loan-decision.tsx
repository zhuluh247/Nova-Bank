"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Alert, Button, Input, Label } from "./ui";

export function LoanDecision({
  loanId,
  defaultAprBps,
}: {
  loanId: string;
  defaultAprBps: number;
}) {
  const router = useRouter();
  const [apr, setApr] = useState((defaultAprBps / 100).toFixed(2));
  const [busy, setBusy] = useState<"approve" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(action: "approve" | "decline") {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/loans/${loanId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, aprBps: Math.round(parseFloat(apr || "0") * 100) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Decision failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      <div>
        <Label htmlFor={`apr-${loanId}`}>APR (%)</Label>
        <Input
          id={`apr-${loanId}`}
          inputMode="decimal"
          value={apr}
          onChange={(e) => setApr(e.target.value)}
          className="max-w-[130px]"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="success" loading={busy === "approve"} onClick={() => decide("approve")}>
          <Check className="h-3.5 w-3.5" /> Approve & disburse
        </Button>
        <Button size="sm" variant="danger" loading={busy === "decline"} onClick={() => decide("decline")}>
          <X className="h-3.5 w-3.5" /> Decline
        </Button>
      </div>
    </div>
  );
}
