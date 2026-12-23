import { db } from "@/lib/db";
import { readNeonSession } from "@/lib/neon-auth";

export async function getSession() {
  const { data } = await readNeonSession();
  const identity = data?.user;
  if (!identity?.emailVerified) return null;

  const id = 'neon:' + identity.id;
  const email = identity.email.trim().toLowerCase();
  const role = email === process.env.ADMIN_EMAIL?.trim().toLowerCase() ? 'ADMIN' : 'USER';
  const existing = await db.user.findUnique({ where: { id } });
  const profile = existing && existing.email === email && existing.name === identity.name && existing.role === role
    ? existing
    : await db.user.upsert({
        where: { id },
        create: { id, email, name: identity.name, role, passwordHash: '', emailVerifiedAt: new Date() },
        update: { email, name: identity.name, role, emailVerifiedAt: new Date() },
      });
  const { name, createdAt, emailVerifiedAt } = profile;
  return { id, email, name, role, createdAt, emailVerifiedAt };
}
export async function isAdmin() {
  return (await getSession())?.role === "ADMIN";
}
