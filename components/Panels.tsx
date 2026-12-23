"use client";
import { useRef } from "react";
import { emptyRow, move, setCell } from "@/lib/table";
import { uid, type Block, type BlockType, type Col, type ColType, type Doc, type FlyerDoc, type TableDoc } from "@/lib/types";
import { lines, splitPair, type Change } from "./Sheets";
import { toast } from "./Toasts";

const Check = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <label className="check"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />{label}</label>
);
const Range = ({ label, v, min, max, set }: { label: string; v: number; min: number; max: number; set: (v: number) => void }) => (
  <label className="range"><span>{label}</span><input type="range" min={min} max={max} value={v} onChange={(e) => set(+e.target.value)} /></label>
);
const Order = ({ i, n, go, del, what }: { i: number; n: number; go: (to: number) => void; del?: () => void; what: string }) => (
  <span className="order">
    <button aria-label={`העלאת ${what}`} title="למעלה" disabled={i === 0} onClick={() => go(i - 1)}>↑</button>
    <button aria-label={`הורדת ${what}`} title="למטה" disabled={i === n - 1} onClick={() => go(i + 1)}>↓</button>
    <button aria-label={`מחיקת ${what}`} title="מחיקה" disabled={!del} onClick={del}>✕</button>
  </span>
);

function PageSettings({ doc, change }: { doc: Doc; change: Change }) {
  const set = (p: Partial<Doc>, tag?: string) => change((d) => ({ ...d, ...p }) as Doc, tag);
  return (
    <section><h2>דף</h2>
      <div className="two">
        <label>גודל<select value={doc.paper} onChange={(e) => set({ paper: e.target.value as Doc["paper"] })}><option>A3</option><option>A4</option><option>A5</option></select></label>
        <label>כיוון<select value={doc.landscape ? "l" : "p"} onChange={(e) => set({ landscape: e.target.value === "l" })}><option value="p">לאורך</option><option value="l">לרוחב</option></select></label>
      </div>
      <Range label="גודל טקסט" v={doc.font} min={doc.kind === "table" ? 9 : 10} max={doc.kind === "table" ? 24 : 30} set={(font) => set({ font }, "font")} />
      <Range label="ה־ד׳ שברקע" v={doc.mark} min={0} max={60} set={(mark) => set({ mark }, "mark")} />
    </section>
  );
}

export function TablePanel({ doc, change }: { doc: TableDoc; change: Change<TableDoc> }) {
  const col = (id: string, p: Partial<Col>, tag?: string) => change((d) => ({ ...d, cols: d.cols.map((c) => (c.id === id ? { ...c, ...p } : c)) }), tag);
  const setRows = (n: number) => change((d) => ({ ...d, rows: Array.from({ length: Math.min(1000, Math.max(1, n)) }, (_, i) => d.rows[i] ?? emptyRow()) }));
  const lastUsed = doc.rows.findLastIndex((r) => Object.values(r.cells).some(Boolean)) + 1;
  return (
    <>
      <section><h2>עמודות</h2>
        {doc.cols.map((c, i) => (
          <div className="item" key={c.id}>
            <div className="item-top"><input id={"col" + c.id} aria-label="שם העמודה" value={c.name} onChange={(e) => col(c.id, { name: e.target.value }, "h" + c.id)} />
              <Order i={i} n={doc.cols.length} what="עמודה" go={(to) => change((d) => ({ ...d, cols: move(d.cols, i, to) }))}
                del={doc.cols.length > 1 ? () => change((d) => ({ ...d, cols: d.cols.filter((x) => x.id !== c.id) })) : undefined} /></div>
            <div className="two">
              <select aria-label="סוג העמודה" value={c.type} onChange={(e) => col(c.id, { type: e.target.value as ColType })}><option value="text">טקסט</option><option value="time">שעה</option><option value="check">סימון</option></select>
              <Range label="רוחב" v={c.w} min={1} max={10} set={(w) => col(c.id, { w }, "w" + c.id)} />
            </div>
          </div>
        ))}
        <button className="add" disabled={doc.cols.length >= 30} onClick={() => change((d) => ({ ...d, cols: [...d.cols, { id: uid(), name: "עמודה חדשה", type: "text", w: 3 }] }))}>הוספת עמודה</button>
      </section>
      <section><h2>שורות</h2>
        <div className="stepper"><button aria-label="פחות שורות" disabled={doc.rows.length <= Math.max(1, lastUsed)} onClick={() => setRows(doc.rows.length - 1)}>−</button>
          <output>{doc.rows.length}</output><button aria-label="עוד שורה" onClick={() => setRows(doc.rows.length + 1)}>+</button>
          <button className="wide" onClick={() => setRows(doc.rows.length + 10)}>עוד 10</button></div>
        <Range label="גובה שורה" v={doc.rowPx} min={22} max={90} set={(rowPx) => change((d) => ({ ...d, rowPx }), "rowPx")} />
        <Check label="למתוח את השורות עד סוף הדף" on={doc.fill} set={(fill) => change((d) => ({ ...d, fill }))} />
        <Check label="מספור שורות" on={doc.numbered} set={(numbered) => change((d) => ({ ...d, numbered }))} />
        <Check label="שורת תאריך" on={doc.showDate} set={(showDate) => change((d) => ({ ...d, showDate }))} />
      </section>
      <PageSettings doc={doc} change={change as unknown as Change} />
    </>
  );
}

/** The same cells as the page, at a size a thumb can use. */
export function PhoneGrid({ doc, change }: { doc: TableDoc; change: Change<TableDoc> }) {
  return (
    <div className="grid">
      <label className="grid-title">כותרת<input value={doc.title} onChange={(e) => change((d) => ({ ...d, title: e.target.value }), "title")} /></label>
      {doc.showDate && <label className="grid-title">תאריך<input value={doc.date} onChange={(e) => change((d) => ({ ...d, date: e.target.value }), "date")} /></label>}
      {doc.rows.map((r, i) => (
        <div className="item" key={r.id}>
          <div className="item-top"><b>שורה {i + 1}</b><Order i={i} n={doc.rows.length} what="שורה" go={(to) => change((d) => ({ ...d, rows: move(d.rows, i, to) }))}
            del={doc.rows.length > 1 ? () => change((d) => ({ ...d, rows: d.rows.filter((x) => x.id !== r.id) })) : undefined} /></div>
          {doc.cols.map((c) => c.type === "check"
            ? <Check key={c.id} label={c.name} on={!!r.cells[c.id]} set={(v) => change((d) => setCell(d, r.id, c.id, v ? "1" : ""))} />
            : <label className="cell-field" key={c.id}><span>{c.name}</span><textarea rows={1} value={r.cells[c.id] ?? ""} onChange={(e) => change((d) => setCell(d, r.id, c.id, e.target.value), r.id + c.id)} /></label>)}
        </div>
      ))}
      <button className="add" onClick={() => change((d) => ({ ...d, rows: [...d.rows, emptyRow()] }))}>הוספת שורה</button>
    </div>
  );
}

const NAMES: Record<BlockType, string> = { heading: "כותרת", text: "טקסט", list: "רשימה", info: "פרטים", callout: "דגש", image: "תמונה" };

async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

function BlockEditor({ b, set }: { b: Block; set: (p: Partial<Block>, tag?: string) => void }) {
  const text = (v: string) => set({ text: v }, b.id);
  if (b.type === "info") {
    const ls = lines(b.text);
    const put = (i: number, k: 0 | 1, v: string) => { const p = splitPair(ls[i]); p[k] = v.replace(/[\t\n]/g, " "); text(ls.map((l, j) => (j === i ? p.join("\t") : l)).join("\n")); };
    return <>{ls.map((l, i) => { const p = splitPair(l); return (
      <div className="pair" key={i}><input aria-label="שם הפרט" placeholder="מה" value={p[0]} onChange={(e) => put(i, 0, e.target.value)} />
        <input aria-label="ערך הפרט" placeholder="פרטים" value={p[1]} onChange={(e) => put(i, 1, e.target.value)} />
        <button aria-label="מחיקת הפרט" disabled={ls.length === 1} onClick={() => set({ text: ls.filter((_, j) => j !== i).join("\n") })}>✕</button></div>); })}
      <button className="add small" onClick={() => set({ text: b.text + "\n\t" })}>עוד פרט</button></>;
  }
  if (b.type === "image") return (
    <><label className="file">{b.src ? "החלפת תמונה" : "בחירת תמונה"}<input type="file" accept="image/*" onChange={async (e) => {
      const f = e.target.files?.[0]; e.target.value = "";
      if (f) try { set({ src: await shrink(f) }); } catch { toast("אי אפשר לפתוח את התמונה. נסו JPG או PNG."); }
    }} /></label><input aria-label="כיתוב לתמונה" placeholder="כיתוב (לא חובה)" value={b.text} onChange={(e) => text(e.target.value)} /></>);
  if (b.type === "heading") return <input aria-label="כותרת" value={b.text} onChange={(e) => text(e.target.value)} />;
  return <textarea aria-label={NAMES[b.type]} rows={b.type === "list" ? 5 : 3} placeholder={b.type === "list" ? "כל שורה היא פריט" : ""} value={b.text} onChange={(e) => text(e.target.value)} />;
}

export function FlyerPanel({ doc, change }: { doc: FlyerDoc; change: Change<FlyerDoc> }) {
  const end = useRef<HTMLDivElement>(null);
  return (
    <>
      <section><h2>כותרת</h2>
        <input aria-label="כותרת הפלייר" value={doc.title} onChange={(e) => change((d) => ({ ...d, title: e.target.value }), "title")} />
        <div className="themes" role="group" aria-label="סגנון">{([["field", "שטח"], ["clean", "נקי"], ["night", "לילה"]] as const).map(([t, n]) =>
          <button key={t} className={"swatch " + t} aria-pressed={doc.theme === t} onClick={() => change((d) => ({ ...d, theme: t }))}>{n}</button>)}</div>
      </section>
      <section><h2>תוכן</h2>
        {doc.blocks.map((b, i) => (
          <div className="item" key={b.id}>
            <div className="item-top"><b>{NAMES[b.type]}</b><Order i={i} n={doc.blocks.length} what={NAMES[b.type]} go={(to) => change((d) => ({ ...d, blocks: move(d.blocks, i, to) }))}
              del={() => change((d) => ({ ...d, blocks: d.blocks.filter((x) => x.id !== b.id) }))} /></div>
            <BlockEditor b={b} set={(p, tag) => change((d) => ({ ...d, blocks: d.blocks.map((x) => (x.id === b.id ? { ...x, ...p } : x)) }), tag)} />
          </div>
        ))}
        <div ref={end} className="adders">{(Object.keys(NAMES) as BlockType[]).map((t) => (
          <button key={t} onClick={() => { change((d) => ({ ...d, blocks: [...d.blocks, { id: uid(), type: t, text: t === "info" ? "\t" : "" }] })); setTimeout(() => end.current?.scrollIntoView({ block: "end" })); }}>+ {NAMES[t]}</button>))}</div>
      </section>
      <PageSettings doc={doc} change={change as unknown as Change} />
    </>
  );
}
