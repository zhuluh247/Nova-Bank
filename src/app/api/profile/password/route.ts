import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireActiveUser } from "@/lib/api";

type Body = { currentPassword?: string; newPassword?: string };

export async function POST(req: Request) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  const currentPassword = body?.currentPassword ?? "";
  const newPassword = body?.newPassword ?? "";

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return fail("Your current password is incorrect.", 401);
  if (newPassword.length < 8) return fail("New password must be at least 8 characters.");

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashed },
  });

  return ok({ ok: true });
}
