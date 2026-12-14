import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";
import { maskAccount } from "@/lib/money";

type Body = { email?: string };

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!email) return fail("Provide an email.");

  const user = await prisma.user.findUnique({
    where: { email },
    include: { accounts: { orderBy: { createdAt: "asc" } } },
  });

  if (!user) return ok({ found: false });

  return ok({
    found: true,
    userId: user.id,
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    accounts: user.accounts.map((a) => ({
      id: a.id,
      label: `${a.type === "CHECKING" ? "Checking" : "Savings"} ${maskAccount(a.accountNumber)}`,
      balance: a.balance,
      status: a.status,
    })),
  });
}
