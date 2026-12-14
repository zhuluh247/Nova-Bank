import { redirect } from "next/navigation";
import { BadgeCheck, Clock, Mail, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { fmtDate, initials } from "@/lib/money";
import { Card, CardHeader, Badge, Avatar } from "@/components/ui";
import { ProfileForm, PasswordForm } from "@/components/profile-forms";

export const metadata = { title: "Profile — Nova Bank" };

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const accountCount = await prisma.account.count({ where: { userId: user.id } });
  const cardCount = await prisma.card.count({ where: { userId: user.id } });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-[13.5px] text-muted">Your personal details and account security.</p>
      </div>

      {/* Identity card */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-brand opacity-90" />
        <div className="px-6 pb-6 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="rounded-full border-4 border-surface shadow-card">
                <Avatar text={initials(user.firstName, user.lastName)} size={64} />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-text">
                  {user.firstName} {user.lastName}
                </h2>
                <p className="flex items-center gap-1.5 text-[13px] text-muted">
                  <Mail className="h-3.5 w-3.5" /> {user.email}
                  {user.phone && (
                    <>
                      <span className="mx-1 h-3 w-px bg-border" />
                      <Phone className="h-3.5 w-3.5" /> {user.phone}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={user.kycStatus === "VERIFIED" ? "green" : user.kycStatus === "PENDING" ? "amber" : "red"}>
                <BadgeCheck className="h-3.5 w-3.5" />
                Identity {user.kycStatus.toLowerCase()}
              </Badge>
              <Badge tone="cyan">
                <Clock className="h-3.5 w-3.5" /> Member since {fmtDate(user.createdAt)}
              </Badge>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              ["Accounts", String(accountCount)],
              ["Virtual cards", String(cardCount)],
              ["Two-step verification", "Enabled"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border bg-surface-2/50 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
                <p className="mt-0.5 font-display text-[15px] font-bold text-text">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {user.kycStatus !== "VERIFIED" && (
        <Card className="flex items-start gap-3 border-amber-500/30 bg-amber-500/5 px-5 py-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-[13px] leading-relaxed text-muted">
            <span className="font-semibold text-text">Identity verification pending.</span> A Nova
            administrator verifies identities. Until verified, some features (loan applications,
            card issuance) may be limited.
          </p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Personal information" subtitle="Keep your details current — payroll and cards depend on them." />
          <div className="p-5">
            <ProfileForm
              initial={{
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone ?? "",
                street: user.street ?? "",
                city: user.city ?? "",
                state: user.state ?? "",
                zip: user.zip ?? "",
              }}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Password & security" subtitle="Choose a strong, unique password." />
          <div className="p-5">
            <PasswordForm />
          </div>
        </Card>
      </div>
    </div>
  );
}
