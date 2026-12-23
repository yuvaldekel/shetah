import "server-only";
import postgres from "postgres";

const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

/** With every setting present the site is shared and needs sign-in. With any missing it keeps documents in the browser. */
export const teamMode = !!(raw && process.env.NEXTAUTH_SECRET && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.ADMIN_EMAILS);

function connect() {
  const url = new URL(raw);
  url.searchParams.delete("channel_binding"); // Neon adds it; this driver would pass it on as a server setting
  return postgres(url.toString(), { max: 3, idle_timeout: 20, prepare: false, onnotice: () => {} });
}
let sql: ReturnType<typeof connect> | undefined;
let ready: Promise<unknown> | undefined;

/** Keep the result in a variable before querying: the production minifier breaks (await db())`...`. */
export async function db() {
  const s = (sql ??= connect());
  ready ??= s.begin(async (t) => {
    await t`select pg_advisory_xact_lock(724411)`;
    await t`create table if not exists members (
      email text primary key, name text not null default '', role text not null check (role in ('admin','editor','viewer')),
      added_by text not null default '', added_at timestamptz not null default now(), last_seen timestamptz)`;
    await t`create table if not exists docs (
      id text primary key, data jsonb not null, version int not null default 1, created_by text not null,
      updated_by text not null, updated_at timestamptz not null default now(), deleted_at timestamptz)`;
  }).catch((e) => { ready = undefined; throw e; });
  await ready;
  return s;
}
