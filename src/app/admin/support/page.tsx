import { redirect } from "next/navigation";
import { LifeBuoy, Mail, MessageSquare } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtDateTime } from "@/lib/money";
import { Card, CardHeader, Badge, Button, EmptyState } from "@/components/ui";
import { SupportStatusToggle } from "@/components/admin-support-actions";

export default async function AdminSupportPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");

  const tickets = await prisma.supportMessage.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const open = tickets.filter((t) => t.status === "OPEN");
  const resolved = tickets.filter((t) => t.status === "RESOLVED");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Support inbox</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          {open.length} open ticket{open.length === 1 ? "" : "s"} · {resolved.length} resolved — messages
          from the public support page and in-app forms land here.
        </p>
      </div>

      {tickets.length === 0 ? (
        <Card>
          <EmptyState icon={<LifeBuoy className="h-5 w-5" />} title="Inbox zero" body="No support messages yet — they'll appear here the moment a customer writes in." />
        </Card>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      t.status === "OPEN" ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500"
                    }`}
                  >
                    {t.status === "OPEN" ? <Mail className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} /> : <MessageSquare className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold text-text">{t.topic}</p>
                      <Badge tone={t.status === "OPEN" ? "amber" : "green"}>{t.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {t.name} · {t.email} · {fmtDateTime(t.createdAt)}
                    </p>
                  </div>
                </div>
                <SupportStatusToggle id={t.id} status={t.status} />
              </div>
              <p className="mt-3 rounded-xl border border-border bg-surface-2/40 px-4 py-3 text-[13px] leading-relaxed text-muted">
                {t.message}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
