import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { role?: "ADMIN" | "USER" };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  const role = body?.role;
  if (role !== "ADMIN" && role !== "USER") return fail("Invalid role.");

  if (id === admin.id && role === "USER") {
    return fail("You cannot demote your own admin account.");
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return fail("User not found.", 404);

  await prisma.user.update({ where: { id }, data: { role } });

  await prisma.notification.create({
    data: {
      userId: id,
      type: "ACCOUNT",
      title: role === "ADMIN" ? "Promoted to administrator" : "Role updated",
      body:
        role === "ADMIN"
          ? "You now have operations console access at /admin."
          : "Your account role has been updated by a Nova administrator.",
    },
  });

  return ok({ ok: true, role });
}
