import { canDelete, ROLES } from "@/lib/roles";
import { allow, fail } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { readDoc, type Doc } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };
type Rec = { data: Doc; version: number; created_by: string; by: string };
const MAX = 4_000_000; // Vercel refuses bodies over 4.5 MB

async function find(id: string): Promise<Rec | undefined> {
  const sql = await db();
  const [r] = await sql<Rec[]>`
  select d.data, d.version, d.created_by, coalesce(nullif(m.name, ''), d.updated_by) as by
  from docs d left join members m on m.email = d.updated_by where d.id = ${id} and d.deleted_at is null`;
  return r;
}

export const GET = (req: Request, { params }: Ctx) => allow(req, ROLES, async () => {
  const r = await find((await params).id);
  if (!r) return fail(404, "gone");
  if (new URL(req.url).searchParams.get("have") === String(r.version)) return Response.json({ same: true });
  return Response.json({ doc: r.data, version: r.version, createdBy: r.created_by, by: r.by });
});

/** Saves over the version the editor started from. If someone saved in between, nothing is overwritten. */
export const PUT = (req: Request, { params }: Ctx) => allow(req, ["admin", "editor"], async (me) => {
  const { id } = await params;
  const text = await req.text();
  if (text.length > MAX) return fail(413, "big");
  let body: { doc?: unknown; base?: unknown };
  try { body = JSON.parse(text); } catch { return fail(400, "bad"); }
  const doc = readDoc(body?.doc);
  if (!doc || doc.id !== id || id.length < 6) return fail(400, "bad");
  doc.updated = Date.now();
  const sql = await db(), data = sql.json(doc as never);
  const [r] = typeof body.base === "number"
    ? await sql`update docs set data = ${data}, version = version + 1, updated_by = ${me.email}, updated_at = now()
        where id = ${id} and version = ${Math.trunc(body.base)} and deleted_at is null returning version`
    : await sql`insert into docs (id, data, created_by, updated_by) values (${id}, ${data}, ${me.email}, ${me.email})
        on conflict (id) do nothing returning version`;
  if (r) return Response.json({ version: r.version });
  const now = await find(id);
  return now || typeof body.base !== "number" ? fail(409, "conflict", { by: now?.by }) : fail(404, "gone");
});

/* Deleting only marks the document, so it can be brought back. */
const mark = (deleted: boolean) => (req: Request, { params }: Ctx) => allow(req, ["admin", "editor"], async (me) => {
  const sql = await db(), { id } = await params;
  const [r] = await sql`select created_by from docs where id = ${id}`;
  if (!r) return fail(404, "gone");
  if (!canDelete(me, r.created_by)) return fail(403, "denied");
  await sql`update docs set deleted_at = ${deleted ? sql`now()` : null} where id = ${id}`;
  return Response.json({ ok: true });
});
export const DELETE = mark(true);
export const POST = mark(false);
