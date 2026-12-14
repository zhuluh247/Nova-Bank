import { prisma } from "@/lib/prisma";
import { ok, fail, readJson, requireActiveUser } from "@/lib/api";

type Body = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
};

export async function PATCH(req: Request) {
  const user = await requireActiveUser();
  if (!user) return fail("Unauthorized", 401);

  const body = await readJson<Body>(req);
  if (!body) return fail("Invalid request");

  const firstName = (body.firstName ?? "").trim();
  const lastName = (body.lastName ?? "").trim();
  if (firstName.length < 1 || lastName.length < 1) {
    return fail("Name fields cannot be empty.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      firstName,
      lastName,
      phone: (body.phone ?? "").trim() || null,
      street: (body.street ?? "").trim() || null,
      city: (body.city ?? "").trim() || null,
      state: (body.state ?? "").trim().toUpperCase().slice(0, 2) || null,
      zip: (body.zip ?? "").trim().slice(0, 10) || null,
    },
  });

  return ok({ ok: true });
}
