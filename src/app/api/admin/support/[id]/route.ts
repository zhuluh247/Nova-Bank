import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireAdmin } from "@/lib/api";

type Body = { status?: "OPEN" | "RESOLVED" };

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return fail("Unauthorized", 401);

  const { id } = await ctx.params;
  const body = await readJson<Body>(req);
  if (body?.status !== "OPEN" && body?.status !== "RESOLVED") return fail("Invalid status.");

  const ticket = await prisma.supportMessage.findUnique({ where: { id } });
  if (!ticket) return fail("Ticket not found.", 404);

  await prisma.supportMessage.update({
    where: { id },
    data: { status: body.status },
  });

  return ok({ ok: true, status: body.status });
}
