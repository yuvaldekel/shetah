"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { emptyRow, move } from "@/lib/table";
import { download, shareLink } from "@/lib/share";
import { saveDoc } from "@/lib/store";
import type { Doc, FlyerDoc, TableDoc } from "@/lib/types";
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
  return { doc: s.now, change, undo, redo, canUndo: s.past.length > 0, canRedo: s.future.length > 0 };
}

function useSaving(doc: Doc) {
  const [state, set] = useState<"saved" | "saving" | "failed">("saved");
  const pending = useRef<Doc | null>(null), first = useRef(doc);
  const flush = useCallback(() => {
    if (!pending.current) return;
    const ok = saveDoc({ ...pending.current, updated: Date.now() });
    if (ok) pending.current = null;
    set(ok ? "saved" : "failed");
  }, []);
  useEffect(() => {
    if (doc === first.current) { if (!pending.current) return; }
    pending.current = doc;
    set("saving");
    const t = setTimeout(flush, 400);
    return () => clearTimeout(t);
  }, [doc, flush]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hide); flush(); };
  }, [flush]);
  return state;
}

export function Editor({ initial }: { initial: Doc }) {
  const { doc, change, undo, redo, canUndo, canRedo } = useHistory(initial);
  const saving = useSaving(doc);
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
    try {
      const { toBlob } = await import("html-to-image");
      const sheets = [...view.current!.querySelectorAll<HTMLElement>(".sheet")];
      const files: File[] = [];
      for (const [i, el] of sheets.entries()) {
        const b = await toBlob(el, { pixelRatio: 2, width: el.offsetWidth, height: el.offsetHeight, style: { margin: "0", boxShadow: "none" } });
        if (!b) throw new Error("empty image");
        const name = (doc.title || "שבוע שטח").replace(/[\\/:*?"<>|]/g, "");
        files.push(new File([b], `${name}${sheets.length > 1 ? ` ${i + 1}` : ""}.png`, { type: "image/png" }));
      }
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
        try { await navigator.share({ files }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
      }
      files.forEach((f) => download(f, f.name));
    } catch { toast("יצירת התמונה נכשלה. אפשר להשתמש ב״הדפסה או PDF״."); } finally { setBusy(false); }
  }

  async function link() {
    try {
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
          <span className={saving === "failed" ? "bad" : ""} role="status">{saving === "failed" ? "לא נשמר: האחסון בדפדפן מלא" : saving === "saving" ? "שומר…" : "נשמר במכשיר הזה"}</span></div>
        <div className="bar-do">
          <button onClick={undo} disabled={!canUndo}>ביטול</button><button onClick={redo} disabled={!canRedo}>חזרה</button>
          <button onClick={link}>קישור</button><button onClick={images} disabled={busy}>{busy ? "מכין…" : "תמונה"}</button>
          <button className="main" onClick={() => window.print()}>הדפסה או PDF</button>
        </div>
      </header>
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
