import "server-only";
import { cache } from "react";
import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import type { Me, Role } from "../roles";
import { db, teamMode } from "./db";

export const cleanEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
/** Managers named in the site's settings. They always get in and cannot be removed from inside the site. */
const fixed = new Set((process.env.ADMIN_EMAILS ?? "").split(/[,;\s]+/).map(cleanEmail).filter(Boolean));
export const isFixed = (email: string) => fixed.has(email);

async function findMember(email: string): Promise<Me | null> {
  if (!email) return null;
  const sql = await db();
  if (isFixed(email)) await sql`insert into members (email, role) values (${email}, 'admin') on conflict (email) do update set role = 'admin' where members.role <> 'admin'`;
  const [m] = await sql<{ email: string; name: string; role: Role }[]>`select email, name, role from members where email = ${email}`;
  return m ? { email: m.email, name: m.name || m.email, role: m.role } : null;
}

export const authOptions: NextAuthOptions = {
  providers: [GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID ?? "", clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    authorization: { params: { prompt: "select_account", scope: "openid email profile" } },
  })],
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    async signIn({ profile }) {
      const p = profile as { email?: string; email_verified?: boolean; name?: string } | undefined;
      const email = cleanEmail(p?.email);
      if (p?.email_verified !== true || !(await findMember(email))) return false;
      const sql = await db();
      await sql`update members set name = ${(p.name ?? "").slice(0, 120)}, last_seen = now() where email = ${email}`;
      return true;
    },
  },
};

/** The role is read from the database on every request, so removing someone takes effect at once. */
export const whoami = cache(async (): Promise<{ me: Me | null; email: string }> => {
  if (!teamMode) return { me: null, email: "" };
  const email = cleanEmail((await getServerSession(authOptions))?.user?.email);
  return { me: await findMember(email), email };
});

export const fail = (status: number, error: string, more: object = {}) => Response.json({ error, ...more }, { status });

/** Runs a request only for a signed-in member holding one of the given roles. */
export async function allow(req: Request, roles: Role[], run: (me: Me) => Promise<Response>): Promise<Response> {
  if (!teamMode) return fail(404, "off");
  if (req.method !== "GET") {
    const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail(403, "denied");
  }
  try {
    const { me } = await whoami();
    if (!me) return fail(401, "signin");
    if (!roles.includes(me.role)) return fail(403, "denied");
    return await run(me);
  } catch (e) {
    console.error(e);
    return fail(500, "server");
  }
}
