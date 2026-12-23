"use client";
import { readDoc, uid, type Doc } from "./types";

export type Item = { doc: Doc; version: number | null; createdBy: string; by: string };
export type Problem = "full" | "big" | "conflict" | "gone" | "denied" | "signin" | "offline";
export type Saved = { ok: true; version: number | null } | { ok: false; why: Problem; by?: string };
export type Store = {
  shared: boolean;
  list(): Promise<Item[]>;
  /** null: no such document. "same": still at the version given. */
  get(id: string, have?: number | null): Promise<Item | "same" | null>;
  /** base is the version the edit started from, null for a new document. */
  save(d: Doc, base: number | null, fresh?: boolean): Promise<Saved>;
  remove(id: string): Promise<boolean>;
  restore(d: Doc): Promise<boolean>;
  watch(f: () => void): () => void;
};
export const PROBLEM: Record<Problem, string> = {
  full: "האחסון בדפדפן מלא. מחקו מסמך ונסו שוב.", big: "המסמך גדול מדי. הסירו תמונה ונסו שוב.",
  conflict: "מישהו אחר שמר גרסה חדשה.", gone: "המסמך נמחק.", denied: "אין לכם הרשאה לשינוי הזה.",
  signin: "צריך להתחבר מחדש.", offline: "אין חיבור לשרת. נסו שוב.",
};
export const copyOf = (d: Doc, title = d.title): Doc => ({ ...structuredClone(d), id: uid(), title, updated: Date.now() });

/* ---- this browser only ---- */
const KEY = "shetah.docs.v1";
function read(): Doc[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.map(readDoc).filter((d): d is Doc => !!d) : [];
  } catch { return []; }
}
function write(docs: Doc[]) {
  try { localStorage.setItem(KEY, JSON.stringify(docs)); return true; } catch { return false; }
}
const item = (doc: Doc): Item => ({ doc, version: null, createdBy: "", by: "" });
export const localStore: Store = {
  shared: false,
  async list() { return read().sort((a, b) => b.updated - a.updated).map(item); },
  async get(id) { const d = read().find((x) => x.id === id); return d ? item(d) : null; },
  async save(d, _base, fresh) {
    const all = read();
    if (fresh && all.some((x) => x.id === d.id)) return { ok: false, why: "conflict" };
    return write([{ ...d, updated: Date.now() }, ...all.filter((x) => x.id !== d.id)]) ? { ok: true, version: null } : { ok: false, why: "full" };
  },
  async remove(id) { return write(read().filter((x) => x.id !== id)); },
  async restore(d) { return write([d, ...read().filter((x) => x.id !== d.id)]); },
  watch(f) {
    const on = (e: StorageEvent) => { if (e.key === KEY || e.key === null) f(); };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  },
};

/* ---- shared by the team ---- */
export async function api(path: string, method = "GET", body?: unknown): Promise<{ status: number; data: any }> {
  try {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const r = await fetch(path, { method, body: text, cache: "no-store", headers: text ? { "content-type": "application/json" } : undefined, keepalive: !!text && text.length < 20_000 });
    return { status: r.status, data: await r.json().catch(() => null) };
  } catch { return { status: 0, data: null }; }
}
const WHY: Record<number, Problem> = { 401: "signin", 403: "denied", 404: "gone", 409: "conflict", 413: "big" };
const at = (id: string) => `/api/docs/${encodeURIComponent(id)}`;
export const teamStore: Store = {
  shared: true,
  async list() { const r = await api("/api/docs"); if (r.status !== 200) throw new Error(PROBLEM[WHY[r.status] ?? "offline"]); return r.data; },
  async get(id, have) {
    const r = await api(at(id) + (have ? `?have=${have}` : ""));
    if (r.status === 404) return null;
    if (r.status !== 200) throw new Error(PROBLEM[WHY[r.status] ?? "offline"]);
    return r.data.same ? "same" : r.data;
  },
  async save(d, base) {
    const r = await api(at(d.id), "PUT", { doc: d, base });
    return r.status === 200 ? { ok: true, version: r.data.version } : { ok: false, why: WHY[r.status] ?? "offline", by: r.data?.by };
  },
  async remove(id) { return (await api(at(id), "DELETE")).status === 200; },
  async restore(d) { return (await api(at(d.id), "POST")).status === 200; },
  watch(f) {
    const tick = () => { if (document.visibilityState === "visible") f(); };
    const t = setInterval(tick, 15_000);
    window.addEventListener("focus", tick);
    return () => { clearInterval(t); window.removeEventListener("focus", tick); };
  },
};

/** Adds documents one by one. One whose id is taken comes in as a copy, so nothing is overwritten. */
export async function addAll(store: Store, docs: Doc[]) {
  const done: Doc[] = [];
  for (const d of docs) {
    let r = await store.save(d, null, true);
    if (!r.ok && r.why === "conflict") r = await store.save(copyOf(d), null, true);
    if (!r.ok) return { done, why: r.why };
    done.push(d);
  }
  return { done, why: null };
}
export function parseBackup(text: string) {
  const raw = JSON.parse(text);
  return (Array.isArray(raw) ? raw : [raw]).map(readDoc).filter((d): d is Doc => !!d);
}
