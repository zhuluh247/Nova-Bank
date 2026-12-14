import { prisma } from "@/lib/prisma";
import { ok, fail, readJson } from "@/lib/api";
import { requireActiveUser } from "@/lib/api";

type Body = { email?: string };

export async function POST(req: Request) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!email) return fail("Provide a recipient email.");

  const recipient = await prisma.user.findUnique({
    where: { email },
    include: { accounts: { where: { status: "ACTIVE" } } },
  });

  if (!recipient || recipient.id === user.id) {
    return ok({ found: false });
  }

  return ok({
    found: true,
    name: `${recipient.firstName} ${recipient.lastName}`,
    email: recipient.email,
  });
}
