import { ROLES, type Member, type Role } from "@/lib/roles";
import { allow, cleanEmail, fail, isFixed } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const GET = (req: Request) => allow(req, ["admin"], async () => {
  const sql = await db();
  const rows = await sql<{ email: string; name: string; role: Role; last_seen: Date | null }[]>`
    select email, name, role, last_seen from members order by array_position(array['admin','editor','viewer'], role), added_at`;
  return Response.json(rows.map((r): Member => ({ email: r.email, name: r.name, role: r.role, fixed: isFixed(r.email), lastSeen: r.last_seen?.getTime() ?? null })));
});

/** Invites someone, or changes the role of someone already on the list. */
export const PUT = (req: Request) => allow(req, ["admin"], async (me) => {
  const b = await req.json().catch(() => null);
  const email = cleanEmail(b?.email), role = b?.role as Role;
  if (email.length > 200 || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email) || !ROLES.includes(role)) return fail(400, "bad");
  if (isFixed(email) || email === me.email) return fail(409, "fixed");
  const sql = await db();
  await sql`insert into members (email, role, added_by) values (${email}, ${role}, ${me.email}) on conflict (email) do update set role = excluded.role`;
  return Response.json({ ok: true });
});

export const DELETE = (req: Request) => allow(req, ["admin"], async (me) => {
  const email = cleanEmail((await req.json().catch(() => null))?.email);
  if (isFixed(email) || email === me.email) return fail(409, "fixed");
  const sql = await db();
  await sql`delete from members where email = ${email}`;
  return Response.json({ ok: true });
});
