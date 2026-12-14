"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, Input, Label, Select, Textarea, Alert } from "@/components/ui";

const TOPICS = [
  "Account & profile",
  "Transfers & payments",
  "Cards",
  "Statements & documents",
  "Loans",
  "Security & fraud",
  "Something else",
];

export function SupportForm({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus("sending");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to send your message");
        setStatus("idle");
        return;
      }
      setStatus("sent");
    } catch {
      setError("Network error — please try again.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-card">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <h3 className="mt-4 font-display text-lg font-semibold text-text">Message received</h3>
        <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
          Ticket created — our team replies within one business day. For urgent card issues, call
          the number on the back of your card or use the 24/7 line below.
        </p>
        <Button
          variant="secondary"
          className="mt-5"
          onClick={() => {
            setStatus("idle");
            setMessage("");
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <h3 className="font-display text-lg font-semibold text-text">Send us a message</h3>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="s-name">Full name</Label>
          <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ava Thompson" required />
        </div>
        <div>
          <Label htmlFor="s-email">Email</Label>
          <Input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
      </div>
      <div>
        <Label htmlFor="s-topic">Topic</Label>
        <Select id="s-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="s-message">How can we help?</Label>
        <Textarea
          id="s-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your question or issue — include relevant details like amounts and dates."
          required
        />
      </div>
      <Button type="submit" size="lg" loading={status === "sending"} className="w-full sm:w-auto">
        Submit ticket
      </Button>
    </form>
  );
}
