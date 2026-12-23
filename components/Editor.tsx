"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { exportImages } from "@/lib/export";
import { emptyRow, move } from "@/lib/table";
import { shareLink } from "@/lib/share";
import { copyOf, PROBLEM, type Item, type Problem } from "@/lib/store";
import type { Doc, FlyerDoc, TableDoc } from "@/lib/types";
import { useApp } from "./App";
import { Dalet } from "./Dalet";
import { FlyerPanel, PhoneGrid, TablePanel } from "./Panels";
import { FlyerSheet, Stage, TableSheet, type Active, type Change } from "./Sheets";
import { toast } from "./Toasts";

function useHistory(first: Doc) {
  const [s, set] = useState({ past: [] as Doc[], now: first, future: [] as Doc[], tag: "", at: 0 });
  const change: Change = useCallback((f, tag = "") => {
    const at = Date.now();
    set((o) => {
      const now = f(o.now);
      if (now === o.now) return o;
      const merge = tag !== "" && tag === o.tag && at - o.at < 900;
      return { past: merge ? o.past : [...o.past.slice(-79), o.now], now, future: [], tag, at };
    });
  }, []);
  const undo = useCallback(() => set((o) => o.past.length ? { past: o.past.slice(0, -1), now: o.past.at(-1)!, future: [o.now, ...o.future], tag: "", at: 0 } : o), []);
  const redo = useCallback(() => set((o) => o.future.length ? { past: [...o.past, o.now], now: o.future[0], future: o.future.slice(1), tag: "", at: 0 } : o), []);
  const replace = useCallback((now: Doc) => set({ past: [], now, future: [], tag: "", at: 0 }), []);
  return { doc: s.now, change, replace, undo, redo, canUndo: s.past.length > 0, canRedo: s.future.length > 0 };
}

type Saving = { state: "saved" | "saving" | "failed"; why?: Problem; by?: string };

/** Saves shortly after each change, one request at a time, and picks up other people's changes while nothing is pending. */
function useSaving(doc: Doc, version: number | null, replace: (d: Doc) => void) {
  const { store } = useApp();
  const [s, set] = useState<Saving>({ state: "saved" });
  const pending = useRef<Doc | null>(null), seen = useRef(doc), base = useRef(version), busy = useRef(false), stuck = useRef(false);

  const flush = useCallback(async () => {
    if (busy.current || stuck.current) return;
    busy.current = true;
    while (pending.current) {
      const d = pending.current;
      const r = await store.save(d, base.current);
      if (!r.ok) {
        stuck.current = r.why === "conflict" || r.why === "gone";
        set({ state: "failed", why: r.why, by: r.by });
        break;
      }
      base.current = r.version;
      if (pending.current === d) pending.current = null;
      if (!pending.current) set({ state: "saved" });
    }
    busy.current = false;
  }, [store]);

  useEffect(() => {
    if (doc === seen.current) return;
    seen.current = doc;
    pending.current = doc;
    if (stuck.current) return;
    set({ state: "saving" });
    const t = setTimeout(flush, store.shared ? 900 : 400);
    return () => clearTimeout(t);
  }, [doc, flush, store]);

  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") flush(); };
    const leave = (e: BeforeUnloadEvent) => { flush(); if (store.shared && pending.current) e.preventDefault(); };
    const retry = setInterval(() => { if (pending.current) flush(); }, 6000);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(retry);
      window.removeEventListener("pagehide", flush); window.removeEventListener("beforeunload", leave);
      document.removeEventListener("visibilitychange", hide); flush();
    };
  }, [flush, store]);

  const load = useCallback(async (force = false) => {
    if (!store.shared || (!force && (pending.current || busy.current || stuck.current))) return;
    try {
      const r = await store.get(seen.current.id, force ? null : base.current);
      if (!r || r === "same" || (!force && (pending.current || busy.current || r.version === base.current))) return;
      pending.current = null; stuck.current = false; base.current = r.version; seen.current = r.doc;
      replace(r.doc);
      set({ state: "saved" });
    } catch { /* the next round tries again */ }
  }, [store, replace]);
  useEffect(() => (store.shared ? store.watch(() => load()) : undefined), [store, load]);

  return { ...s, reload: () => load(true), drop: () => { pending.current = null; } };
}

export function Editor({ initial }: { initial: Item }) {
  const { store } = useApp();
  const router = useRouter();
  const { doc, change, replace, undo, redo, canUndo, canRedo } = useHistory(initial.doc);
  const saving = useSaving(doc, initial.version, replace);
  const [active, setActive] = useState<Active>(null);
  const [over, setOver] = useState(false);
  const [tab, setTab] = useState<"edit" | "design" | "view">("edit");
  const [busy, setBusy] = useState(false);
  const view = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const z = e.code === "KeyZ", y = e.code === "KeyY";
      if (!z && !y) return;
      e.preventDefault();
      if (y || e.shiftKey) redo(); else undo();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [undo, redo]);

  async function images() {
    setBusy(true);
    await exportImages(view.current!, doc.title);
    setBusy(false);
  }
  async function keepMine() {
    const c = copyOf(doc, doc.title + " (הגרסה שלי)");
    const r = await store.save(c, null, true);
    if (!r.ok) return toast(PROBLEM[r.why]);
    saving.drop();
    router.push(`/doc/${c.id}`);
  }

  async function link() {
    try {
      if (store.shared) {
        await navigator.clipboard.writeText(`${location.origin}/doc/${doc.id}`);
        toast("הקישור הועתק. הוא נפתח רק למי שהוזמן לאתר.");
        return;
      }
      const url = await shareLink(doc);
      const lost = doc.kind === "flyer" && doc.blocks.some((b) => b.type === "image" && b.src);
      if (url.length > 12_000) { toast("המסמך ארוך מדי לקישור. שלחו אותו כקובץ גיבוי מדף הבית."); return; }
      await navigator.clipboard.writeText(url);
      toast(lost ? "הקישור הועתק, בלי התמונות. להעברת תמונות שלחו כתמונה או כקובץ." : "הקישור הועתק. מי שפותח אותו מקבל עותק משלו.");
    } catch { toast("לא הצלחנו להעתיק את הקישור."); }
  }

  const changeT = change as unknown as Change<TableDoc>, changeF = change as unknown as Change<FlyerDoc>;
  const at = doc.kind === "table" && active ? doc.rows.findIndex((r) => r.id === active.row) : -1;
  const rows = (f: (r: TableDoc["rows"]) => TableDoc["rows"]) => changeT((d) => ({ ...d, rows: f(d.rows) }));

  return (
    <div className="editor" data-tab={tab}>
      <header className="bar">
        <Link href="/" className="home" aria-label="לכל המסמכים"><Dalet edge="#fff" /></Link>
        <div className="bar-name"><b>{doc.title || "ללא כותרת"}</b>
          <span className={saving.state === "failed" ? "bad" : ""} role="status">{saving.state === "failed" ? "לא נשמר. " + PROBLEM[saving.why!] : saving.state === "saving" ? "שומר…" : store.shared ? "נשמר לכל הפלוגה" : "נשמר במכשיר הזה"}</span></div>
        <div className="bar-do">
          <button onClick={undo} disabled={!canUndo}>ביטול</button><button onClick={redo} disabled={!canRedo}>חזרה</button>
          <button onClick={link}>קישור</button><button onClick={images} disabled={busy}>{busy ? "מכין…" : "תמונה"}</button>
          <button className="main" onClick={() => window.print()}>הדפסה או PDF</button>
        </div>
      </header>
      {saving.state === "failed" && (saving.why === "conflict" || saving.why === "gone") && <div className="clash" role="alert">
        <p>{saving.why === "gone" ? "המסמך נמחק בזמן שערכתם אותו." : `${saving.by ?? "מישהו"} שמר/ה גרסה חדשה בזמן שערכתם. השינויים האחרונים שלכם עוד לא נשמרו.`}</p>
        <button onClick={keepMine}>לשמור את שלי כעותק</button>
        {saving.why === "conflict" && <button onClick={saving.reload}>לעבור לגרסה החדשה</button>}</div>}
      <nav className="tabs" aria-label="תצוגה">
        {([["edit", "תוכן"], ...(doc.kind === "table" ? [["design", "מבנה"]] : []), ["view", "הדף"]] as [typeof tab, string][]).map(([t, n]) =>
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{n}</button>)}
      </nav>
      <div className="work">
        <aside className="panel">{doc.kind === "table" ? <TablePanel doc={doc} change={changeT} /> : <FlyerPanel doc={doc} change={changeF} />}</aside>
        {doc.kind === "table" && <PhoneGrid doc={doc} change={changeT} />}
        <main className="view" ref={view}>
          {doc.kind === "table" && <div className="rowbar">
            {at < 0 ? <span>לוחצים על תא וכותבים. Enter יורד שורה, ואפשר להדביק ישר מאקסל.</span> : <><b>שורה {at + 1}</b>
              <button onClick={() => rows((r) => r.toSpliced(at, 0, emptyRow()))}>שורה מעל</button>
              <button onClick={() => rows((r) => r.toSpliced(at + 1, 0, emptyRow()))}>שורה מתחת</button>
              <button disabled={at === 0} onClick={() => rows((r) => move(r, at, at - 1))}>להעלות</button>
              <button disabled={at === doc.rows.length - 1} onClick={() => rows((r) => move(r, at, at + 1))}>להוריד</button>
              <button disabled={doc.rows.length < 2} onClick={() => rows((r) => r.toSpliced(at, 1))}>למחוק</button></>}
          </div>}
          {over && doc.kind === "flyer" && <p className="warn" role="alert">התוכן ארוך מדי לדף אחד והסוף נחתך. קצרו טקסט או בחרו דף גדול יותר.</p>}
          <Stage doc={doc}>{doc.kind === "table" ? <TableSheet doc={doc} change={changeT} onActive={setActive} /> : <FlyerSheet doc={doc} change={changeF} onOverflow={setOver} />}</Stage>
        </main>
      </div>
    </div>
  );
}
