"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dalet, Emblem } from "@/components/Dalet";
import { DocSheet, Stage } from "@/components/Sheets";
import { toast } from "@/components/Toasts";
import { download } from "@/lib/share";
import { copyOf, importDocs, removeDoc, saveDoc, useDocs } from "@/lib/store";
import { flyers, tables, type Template } from "@/lib/templates";
import type { Doc } from "@/lib/types";

const FULL = "האחסון בדפדפן מלא. מחקו מסמך ונסו שוב.";
const when = (t: number) => new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(t);

export default function Home() {
  const docs = useDocs();
  const router = useRouter();
  const [q, setQ] = useState("");
  const make = (t: Template) => { const d = t.make(); if (saveDoc(d)) router.push(`/doc/${d.id}`); else toast(FULL); };
  const remove = (d: Doc) => { if (removeDoc(d.id)) toast(`״${d.title || "ללא כותרת"}״ נמחק`, { label: "להחזיר", run: () => { if (!saveDoc(d)) toast(FULL); } }); };
  const load = async (f?: File) => {
    if (!f) return;
    try { const r = importDocs(await f.text()); toast(!r.ok ? FULL : r.count ? `נטענו ${r.count} מסמכים` : "אין בקובץ מסמכים"); }
    catch { toast("זה לא קובץ גיבוי של האתר."); }
  };
  const shown = [...(docs ?? [])].sort((a, b) => b.updated - a.updated).filter((d) => d.title.includes(q.trim()));
  const list = (title: string, all: Template[]) => (
    <div className="kind"><h2>{title}</h2><ul>{all.map((t) => <li key={t.name}><button onClick={() => make(t)}><b>{t.name}</b><span>{t.about}</span></button></li>)}</ul></div>
  );
  return (
    <>
      <section className="hero">
        <Dalet tone="mono" className="hero-behind" />
        <div className="hero-in">
          <div><h1>שבוע שטח</h1><p>טבלאות ופליירים לפלוגה ד׳, מוכנים להדפסה ולשליחה.</p>
            <div className="cta"><button className="btn" onClick={() => make(tables[0])}>טבלה חדשה</button><button className="btn ghost" onClick={() => make(flyers[0])}>פלייר חדש</button></div></div>
          <Emblem />
        </div>
      </section>
      <main className="home-main">
        {docs && docs.length > 0 && <section>
          <div className="mine-top"><h2>המסמכים שלי</h2>{docs.length > 4 && <input type="search" aria-label="חיפוש מסמך" placeholder="חיפוש" value={q} onChange={(e) => setQ(e.target.value)} />}</div>
          <ul className="mine">{shown.map((d) => (
            <li key={d.id}>
              <Link href={`/doc/${d.id}`} aria-label={`פתיחת ${d.title || "ללא כותרת"}`}><div className="thumb" inert><Stage doc={d}><DocSheet doc={d} /></Stage></div><b>{d.title || "ללא כותרת"}</b></Link>
              <div className="mine-do"><time>{when(d.updated)}</time><button onClick={() => { if (!saveDoc(copyOf(d, d.title + " (עותק)"))) toast(FULL); }}>שכפול</button><button onClick={() => remove(d)}>מחיקה</button></div>
            </li>))}</ul>
          {!shown.length && <p>אין מסמך בשם הזה.</p>}
        </section>}
        <section className="start">{list("להתחיל מטבלה", tables)}{list("להתחיל מפלייר", flyers)}</section>
        <section className="keep"><p>המסמכים נשמרים רק בדפדפן הזה. לגיבוי או להעברה למכשיר אחר, מורידים קובץ.</p>
          <div><button className="btn line" disabled={!docs?.length} onClick={() => download(new Blob([JSON.stringify(docs)], { type: "application/json" }), "גיבוי שבוע שטח.json")}>הורדת גיבוי</button>
            <label className="btn line">טעינת גיבוי<input type="file" accept=".json,application/json" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} /></label></div></section>
      </main>
    </>
  );
}
