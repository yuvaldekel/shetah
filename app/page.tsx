"use client";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Gate, useApp } from "@/components/App";
import { Dalet, Emblem } from "@/components/Dalet";
import { DocSheet, Stage } from "@/components/Sheets";
import { toast } from "@/components/Toasts";
import { canDelete, ROLE_NAME } from "@/lib/roles";
import { download } from "@/lib/share";
import { addAll, copyOf, localStore, parseBackup, PROBLEM, type Item } from "@/lib/store";
import { flyers, tables, type Template } from "@/lib/templates";
import type { Doc } from "@/lib/types";

const when = (t: number) => new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(t);

function Home() {
  const { store, me, edits } = useApp();
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [left, setLeft] = useState<Doc[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try { setItems(await store.list()); setError(""); } catch (e) { setError((e as Error).message); }
    if (store.shared && edits) setLeft((await localStore.list()).map((i) => i.doc));
  }, [store, edits]);
  useEffect(() => { refresh(); return store.watch(refresh); }, [refresh, store]);

  const make = async (t: Template) => { const d = t.make(), r = await store.save(d, null, true); if (r.ok) router.push(`/doc/${d.id}`); else toast(PROBLEM[r.why]); };
  /* The list leaves out pictures, so anything that copies a document reads it in full first. */
  const full = async (id: string) => { const r = await store.get(id); if (!r || r === "same") throw new Error(PROBLEM.gone); return r.doc; };
  const duplicate = async (d: Doc) => {
    try { const r = await store.save(copyOf(await full(d.id), d.title + " (עותק)"), null, true); if (!r.ok) toast(PROBLEM[r.why]); } catch (e) { toast((e as Error).message); }
    refresh();
  };
  const remove = async (d: Doc) => {
    if (!(await store.remove(d.id))) return toast("המחיקה לא הצליחה. נסו שוב.");
    toast(`״${d.title || "ללא כותרת"}״ נמחק`, { label: "להחזיר", run: async () => { if (!(await store.restore(d))) toast("השחזור לא הצליח."); refresh(); } });
    refresh();
  };
  const backup = async () => {
    setBusy(true);
    try {
      const all: Doc[] = [];
      for (const i of items ?? []) all.push(await full(i.doc.id));
      download(new Blob([JSON.stringify(all)], { type: "application/json" }), "גיבוי שבוע שטח.json");
    } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  const load = async (f?: File) => {
    if (!f) return;
    let docs: Doc[];
    try { docs = parseBackup(await f.text()); } catch { return toast("זה לא קובץ גיבוי של האתר."); }
    const r = await addAll(store, docs);
    toast(r.why ? `נטענו ${r.done.length} מתוך ${docs.length}. ${PROBLEM[r.why]}` : docs.length ? `נטענו ${docs.length} מסמכים` : "אין בקובץ מסמכים");
    refresh();
  };
  const moveIn = async () => {
    setBusy(true);
    const r = await addAll(store, left);
    for (const d of r.done) await localStore.remove(d.id);
    toast(r.why ? `הועברו ${r.done.length} מתוך ${left.length}. ${PROBLEM[r.why]}` : "המסמכים הועברו לפלוגה");
    setBusy(false);
    refresh();
  };
  const shown = (items ?? []).filter((i) => i.doc.title.includes(q.trim()));
  const list = (title: string, all: Template[]) => (
    <div className="kind"><h2>{title}</h2><ul>{all.map((t) => <li key={t.name}><button onClick={() => make(t)}><b>{t.name}</b><span>{t.about}</span></button></li>)}</ul></div>
  );
  return (
    <>
      <section className="hero">
        <Dalet tone="mono" className="hero-behind" />
        {me && <nav className="who" aria-label="חשבון"><span>{me.name}, {ROLE_NAME[me.role]}</span>{me.role === "admin" && <Link href="/team">צוות והרשאות</Link>}<button onClick={() => signOut({ callbackUrl: "/" })}>יציאה</button></nav>}
        <div className="hero-in">
          <div><h1>שבוע שטח</h1><p>טבלאות ופליירים לפלוגה ד׳, מוכנים להדפסה ולשליחה.</p>
            {edits && <div className="cta"><button className="btn" onClick={() => make(tables[0])}>טבלה חדשה</button><button className="btn ghost" onClick={() => make(flyers[0])}>פלייר חדש</button></div>}</div>
          <Emblem />
        </div>
      </section>
      <main className="home-main">
        {error && <p className="warn" role="alert">{error}</p>}
        {left.length > 0 && <section className="movein"><p>יש במכשיר הזה {left.length === 1 ? "מסמך אחד" : `${left.length} מסמכים`} מלפני הכניסה לחשבון. אחרי ההעברה כל הפלוגה תראה אותם.</p><button className="btn" disabled={busy} onClick={moveIn}>להעביר לפלוגה</button></section>}
        {items && (items.length > 0 || !edits) && <section>
          <div className="mine-top"><h2>{store.shared ? "המסמכים של הפלוגה" : "המסמכים שלי"}</h2>{items.length > 4 && <input type="search" aria-label="חיפוש מסמך" placeholder="חיפוש" value={q} onChange={(e) => setQ(e.target.value)} />}</div>
          <ul className="mine">{shown.map(({ doc: d, by, createdBy }) => (
            <li key={d.id}>
              <Link href={`/doc/${d.id}`} aria-label={`פתיחת ${d.title || "ללא כותרת"}`}><div className="thumb" inert><Stage doc={d}><DocSheet doc={d} /></Stage></div><b>{d.title || "ללא כותרת"}</b></Link>
              <div className="mine-do"><time>{when(d.updated)}{by && <><br />{by}</>}</time>{edits && <button onClick={() => duplicate(d)}>שכפול</button>}{(!me || canDelete(me, createdBy)) && <button onClick={() => remove(d)}>מחיקה</button>}</div>
            </li>))}</ul>
          {!shown.length && <p>{items.length ? "אין מסמך בשם הזה." : "עוד אין מסמכים. ברגע שעורך ייצור מסמך, הוא יופיע כאן."}</p>}
        </section>}
        {edits && <section className="start">{list("להתחיל מטבלה", tables)}{list("להתחיל מפלייר", flyers)}</section>}
        <section className="keep"><p>{store.shared ? "המסמכים משותפים לכל מי שהוזמן. אין להעלות מידע מסווג." : "המסמכים נשמרים רק בדפדפן הזה. לגיבוי או להעברה למכשיר אחר, מורידים קובץ."}</p>
          <div><button className="btn line" disabled={busy || !items?.length} onClick={backup}>הורדת גיבוי</button>
            {edits && <label className="btn line">טעינת גיבוי<input type="file" accept=".json,application/json" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} /></label>}</div></section>
      </main>
    </>
  );
}

export default function Page() { return <Gate><Home /></Gate>; }
