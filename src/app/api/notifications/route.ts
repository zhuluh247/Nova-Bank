import { prisma } from "@/lib/prisma";
import { ok, fail, requireActiveUser } from "@/lib/api";

export async function GET() {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const [items, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);

  return ok({ items, unread });
}

/** Mark all notifications as read. */
export async function POST() {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  return ok({ ok: true });
}
