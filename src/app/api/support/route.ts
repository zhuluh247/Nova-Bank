import { prisma } from "@/lib/prisma";
import { ok, fail, readJson } from "@/lib/api";

type Body = { name?: string; email?: string; topic?: string; message?: string };

export async function POST(req: Request) {
  const body = await readJson<Body>(req);
  if (!body) return fail("Invalid request");

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const topic = (body.topic ?? "").trim().slice(0, 80) || "General question";
  const message = (body.message ?? "").trim().slice(0, 4000);

  if (name.length < 2) return fail("Please include your name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email so we can reply.");
  if (message.length < 10) return fail("Tell us a bit more so we can help (10+ characters).");

  // Attach to the signed-in user when applicable (for their own tickets)
  const { getSessionUser } = await import("@/lib/session");
  const sessionUser = await getSessionUser();

  await prisma.supportMessage.create({
    data: {
      name,
      email,
      topic,
      message,
      userId: sessionUser?.id ?? null,
    },
  });

  return ok({ ok: true });
}
