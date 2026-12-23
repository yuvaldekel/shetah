import { ROLES } from "@/lib/roles";
import { allow } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { Doc } from "@/lib/types";

/** Every document, without the pictures inside flyers, which are fetched when a flyer is opened. */
export const GET = (req: Request) => allow(req, ROLES, async () => {
  const sql = await db();
  const rows = await sql<{ data: Doc; version: number; created_by: string; by: string }[]>`
    select d.data, d.version, d.created_by, coalesce(nullif(m.name, ''), d.updated_by) as by
    from docs d left join members m on m.email = d.updated_by
    where d.deleted_at is null order by d.updated_at desc limit 500`;
  return Response.json(rows.map((r) => ({
    doc: r.data.kind === "flyer" ? { ...r.data, blocks: r.data.blocks.map((b) => ({ ...b, src: undefined })) } : r.data,
    version: r.version, createdBy: r.created_by, by: r.by,
  })));
});
