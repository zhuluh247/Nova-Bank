"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Alert } from "@/components/ui";

export type ProfileData = {
  firstName: string;
  lastName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
};

export function ProfileForm({ initial }: { initial: ProfileData }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof ProfileData>(k: K, v: ProfileData[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setStatus("idle");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus("saving");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Unable to save changes");
        setStatus("idle");
        return;
      }
      setStatus("saved");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {status === "saved" && <Alert tone="success">Profile updated.</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="p-first">First name</Label>
          <Input id="p-first" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="p-last">Last name</Label>
          <Input id="p-last" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required />
        </div>
      </div>
      <div>
        <Label htmlFor="p-phone">Mobile number</Label>
        <Input id="p-phone" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="(555) 000-1234" />
      </div>
      <div>
        <Label htmlFor="p-street">Street address</Label>
        <Input id="p-street" value={form.street} onChange={(e) => set("street", e.target.value)} placeholder="1234 Maple Avenue, Apt 5B" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="p-city">City</Label>
          <Input id="p-city" value={form.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="p-state">State</Label>
          <Input id="p-state" value={form.state} onChange={(e) => set("state", e.target.value)} maxLength={2} placeholder="NY" />
        </div>
        <div>
          <Label htmlFor="p-zip">ZIP code</Label>
          <Input id="p-zip" value={form.zip} onChange={(e) => set("zip", e.target.value)} maxLength={10} placeholder="10001" />
        </div>
      </div>
      <Button type="submit" loading={status === "saving"} className="sm:w-auto w-full">
        Save changes
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setError("New passwords do not match.");
      return;
    }
    if (next.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    setStatus("saving");
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to update password");
        setStatus("idle");
        return;
      }
      setStatus("saved");
      setCurrent("");
      setNext("");
      setConfirm("");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setStatus("idle");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {status === "saved" && <Alert tone="success">Password updated — use it on your next sign-in.</Alert>}
      <div>
        <Label htmlFor="pw-current">Current password</Label>
        <Input id="pw-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="pw-new">New password</Label>
          <Input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="pw-confirm">Confirm new password</Label>
          <Input id="pw-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
      </div>
      <Button type="submit" variant="secondary" loading={status === "saving"} className="sm:w-auto w-full">
        Update password
      </Button>
    </form>
  );
}
