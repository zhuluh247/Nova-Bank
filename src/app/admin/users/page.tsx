import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtUSD, fmtDate, initials } from "@/lib/money";
import { Card, CardHeader, Input, Button, Badge, Avatar, EmptyState } from "@/components/ui";

type SP = { [k: string]: string | string[] | undefined };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().toLowerCase();

  const users = await prisma.user.findMany({
    include: { accounts: { select: { balance: true } } },
    orderBy: { createdAt: "desc" },
  });

  const filtered = q
    ? users.filter((u) =>
        `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)
      )
    : users;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Customers</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {users.length} registered users — manage balances, KYC, status and cards.
          </p>
        </div>
        <form method="get" action="/admin/users" className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input name="q" defaultValue={q} placeholder="Search name or email…" className="pl-9" />
        </form>
      </div>

      <Card>
        <CardHeader title="All users" subtitle={q ? `Matching "${q}" — ${filtered.length} result${filtered.length === 1 ? "" : "s"}` : "Newest first"} />
        {filtered.length === 0 ? (
          <EmptyState icon={<Users className="h-5 w-5" />} title="No users match" body="Try a different name or email." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">KYC</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 text-right font-semibold">Accounts</th>
                  <th className="px-4 py-3 text-right font-semibold">Total balance</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((u) => {
                  const total = u.accounts.reduce((s, a) => s + a.balance, 0);
                  return (
                    <tr key={u.id} className="transition-colors hover:bg-surface-2/50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar text={initials(u.firstName, u.lastName)} size={32} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-text">
                              {u.firstName} {u.lastName}
                            </p>
                            <p className="truncate text-[12px] text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted">{fmtDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={u.kycStatus === "VERIFIED" ? "green" : u.kycStatus === "PENDING" ? "amber" : "red"}>
                          {u.kycStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.status === "ACTIVE" ? "green" : "red"}>{u.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.role === "ADMIN" ? "violet" : "gray"}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted">{u.accounts.length}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-text">{fmtUSD(total)}</td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/admin/users/${u.id}`}>
                          <Button variant="secondary" size="sm">Manage</Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
