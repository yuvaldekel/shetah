"use client";
import { useSyncExternalStore } from "react";
import { readDoc, uid, type Doc } from "./types";

/* Documents live in this browser only. Swapping in a shared database means replacing this one file. */
const KEY = "shetah.docs.v1";
let cache: Doc[] | null = null;
const subs = new Set<() => void>();

function read(): Doc[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.map(readDoc).filter((d): d is Doc => !!d) : [];
  } catch { cache = []; }
  return cache;
}
/** False when the browser refused to store the change (storage full or blocked). */
function write(docs: Doc[]) {
  try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch { return false; }
  cache = docs;
  subs.forEach((f) => f());
  return true;
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) { cache = null; subs.forEach((f) => f()); } });
}

/** null until the browser's storage has been read. */
export const useDocs = () => useSyncExternalStore<Doc[] | null>(
  (f) => { subs.add(f); return () => { subs.delete(f); }; }, read, () => null);

export const saveDoc = (d: Doc) => write([d, ...read().filter((x) => x.id !== d.id)]);
export const removeDoc = (id: string) => write(read().filter((x) => x.id !== id));
export const copyOf = (d: Doc, title = d.title): Doc => ({ ...structuredClone(d), id: uid(), title, updated: Date.now() });

/** Adds documents from a file; one whose id already exists comes in as a copy, so nothing is overwritten. */
export function importDocs(text: string) {
  const raw = JSON.parse(text);
  const docs = (Array.isArray(raw) ? raw : [raw]).map(readDoc).filter((d): d is Doc => !!d);
  const have = new Set(read().map((d) => d.id));
  const fresh = docs.map((d) => { const x = have.has(d.id) ? copyOf(d) : d; have.add(x.id); return x; });
  return { count: fresh.length, ok: write([...fresh, ...read()]) };
}
