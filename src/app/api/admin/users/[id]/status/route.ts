import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { action?: "freeze" | "unfreeze" };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  if (body?.action !== "freeze" && body?.action !== "unfreeze") return fail("Invalid action.");

  if (id === admin.id && body.action === "freeze") {
    return fail("You cannot freeze your own admin account.");
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return fail("User not found.", 404);

  await prisma.user.update({
    where: { id },
    data: { status: body.action === "freeze" ? "FROZEN" : "ACTIVE" },
  });

  return ok({ ok: true, status: body.action === "freeze" ? "FROZEN" : "ACTIVE" });
}
