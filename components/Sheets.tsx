"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Dalet, Panorama } from "./Dalet";
import { Editable } from "./Editable";
import { emptyRow, parseTsv, pasteAt, setCell } from "@/lib/table";
import { pageSize, type Block, type Doc, type FlyerDoc, type Row, type TableDoc } from "@/lib/types";

/** Changes made with the same tag in quick succession undo together. */
export type Change<D extends Doc = Doc> = (f: (d: D) => D, tag?: string) => void;
export type Active = { row: string; col: string } | null;

const useFonts = () => {
  const [n, set] = useState(0);
  useEffect(() => { document.fonts.ready.then(() => set(1)); }, []);
  return n;
};

/** Scales real-size pages down to the space available, without changing how they are measured. */
export function Stage({ doc, children }: { doc: Doc; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [s, set] = useState({ k: 0, h: 0 });
  const { w, wmm, hmm } = pageSize(doc);
  useLayoutEffect(() => {
    const fit = () => {
      const k = Math.min(1.25, box.current!.clientWidth / w), h = inner.current!.offsetHeight * k;
      if (k > 0) set((o) => (Math.abs(o.k - k) < 0.001 && Math.abs(o.h - h) < 1 ? o : { k, h }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current!); ro.observe(inner.current!);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div className="stage" ref={box}>
      <style>{`@page{size:${wmm}mm ${hmm}mm;margin:0}`}</style>
      <div className="stage-in" style={{ height: s.h, width: w * s.k }}>
        <div className="stage-scale" ref={inner} style={{ width: w, transform: `scale(${s.k || 1})` }}>{children}</div>
      </div>
    </div>
  );
}

export function TableSheet({ doc, change, onActive }: { doc: TableDoc; change?: Change<TableDoc>; onActive?: (a: Active) => void }) {
  const { w, h } = pageSize(doc);
  const root = useRef<HTMLDivElement>(null);
  const fonts = useFonts();
  const [plan, setPlan] = useState<{ starts: number[]; area: number; head: number }>({ starts: [0], area: 0, head: 0 });

  useLayoutEffect(() => {
    const el = root.current!;
    el.classList.add("measuring");
    const area = el.querySelector<HTMLElement>(".area")!.clientHeight - 2;
    const head = el.querySelector<HTMLElement>("thead")!.offsetHeight;
    const starts = [0];
    let used = head;
    [...el.querySelectorAll<HTMLElement>("tbody tr")].forEach((tr, i) => {
      const rh = tr.offsetHeight;
      if (used + rh > area && i > starts[starts.length - 1]) { starts.push(i); used = head; }
      used += rh;
    });
    el.classList.remove("measuring");
    setPlan((p) => (p.area === area && p.head === head && p.starts.join() === starts.join() ? p : { starts, area, head }));
  }, [doc, fonts]);

  const total = doc.cols.reduce((a, c) => a + c.w, 0);
  const numW = Math.max(34, doc.font * 2.6);
  const pages = plan.starts.map((s, i) => doc.rows.slice(s, plan.starts[i + 1]));

  const focusCell = (r: number, c: number) =>
    root.current?.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${c}"] [tabindex], [data-r="${r}"][data-c="${c}"] [contenteditable]`)?.focus();
  const keys = (r: number, c: number) => (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (r === doc.rows.length - 1 && change) change((d) => ({ ...d, rows: [...d.rows, emptyRow()] }));
      setTimeout(() => focusCell(r + 1, c));
    } else if (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); focusCell(r + (e.key === "ArrowDown" ? 1 : -1), c); }
  };

  const cell = (row: Row, r: number, c: number) => {
    const col = doc.cols[c], v = row.cells[col.id] ?? "";
    const common = { onFocus: () => onActive?.({ row: row.id, col: col.id }), onKeyDown: keys(r, c) };
    const label = `${col.name}, שורה ${r + 1}`;
    if (col.type === "check") return change
      ? <button type="button" tabIndex={0} role="checkbox" aria-checked={!!v} aria-label={label} className={"tick" + (v ? " yes" : "")} onFocus={common.onFocus}
          onClick={() => change((d) => setCell(d, row.id, col.id, v ? "" : "1"))} />
      : <span className={"tick" + (v ? " yes" : "")} />;
    return <Editable {...common} value={v} label={label} className={col.type === "time" ? "time" + (v ? "" : " blank") : ""}
      onChange={change && ((x) => change((d) => setCell(d, row.id, col.id, x), row.id + col.id))}
      onPaste={(e) => {
        const t = e.clipboardData.getData("text/plain");
        if (!change || !/[\t\n]/.test(t.trimEnd())) return;
        e.preventDefault();
        change((d) => pasteAt(d, row.id, col.id, parseTsv(t)));
      }} />;
  };

  return (
    <div ref={root} className="pages">
      {pages.map((rows, p) => {
        const last = p === pages.length - 1;
        const stretch = doc.fill && (last ? Math.min(plan.area, plan.head + rows.length * Math.max(64, doc.rowPx)) : plan.area);
        return (
          <section key={p} className="sheet table-sheet" style={{ width: w, height: h, fontSize: doc.font }}>
            <div className="frame">
              <header>
                <Dalet className="logo" />
                <div className="titles">
                  <Editable single label="שורה עליונה" className="sub" value={doc.subtitle} onChange={change && ((v) => change((d) => ({ ...d, subtitle: v }), "sub"))} />
                  <Editable single label="כותרת הטבלה" className="title" placeholder="כותרת" value={doc.title} onChange={change && ((v) => change((d) => ({ ...d, title: v }), "title"))} />
                </div>
                {doc.showDate && <div className="date"><span>תאריך</span>
                  <Editable single label="תאריך" className="line" value={doc.date} onChange={change && ((v) => change((d) => ({ ...d, date: v }), "date"))} /></div>}
              </header>
              <div className="area">
                {doc.mark > 0 && <Dalet tone="mono" className="behind" style={{ opacity: doc.mark / 100 }} />}
                <table style={stretch && plan.area ? { height: stretch } : undefined}>
                  <colgroup>{doc.numbered && <col style={{ width: numW }} />}{doc.cols.map((c) => <col key={c.id} style={{ width: `${(c.w / total) * 100}%` }} />)}</colgroup>
                  <thead><tr>{doc.numbered && <th>#</th>}{doc.cols.map((c) => (
                    <th key={c.id}><Editable single label="שם העמודה" placeholder="שם" value={c.name}
                      onChange={change && ((v) => change((d) => ({ ...d, cols: d.cols.map((x) => (x.id === c.id ? { ...x, name: v } : x)) }), "h" + c.id))} /></th>
                  ))}</tr></thead>
                  <tbody>{rows.map((row, i) => {
                    const r = plan.starts[p] + i;
                    return <tr key={row.id} style={{ height: doc.rowPx }}>{doc.numbered && <td className="num">{r + 1}</td>}
                      {doc.cols.map((c, j) => <td key={c.id} data-r={r} data-c={j}>{cell(row, r, j)}</td>)}</tr>;
                  })}</tbody>
                </table>
              </div>
              <footer><Editable single label="שורה תחתונה" value={doc.footer} onChange={change && ((v) => change((d) => ({ ...d, footer: v }), "foot"))} />
                {pages.length > 1 && <span>עמוד {p + 1} מתוך {pages.length}</span>}</footer>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export const lines = (t: string) => t.split("\n");
export const splitPair = (l: string): [string, string] => { const i = l.indexOf("\t"); return i < 0 ? [l, ""] : [l.slice(0, i), l.slice(i + 1)]; };

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "heading": return <h2>{b.text}</h2>;
    case "list": return <ul>{lines(b.text).filter((x) => x.trim()).map((x, i) => <li key={i}>{x}</li>)}</ul>;
    case "info": return <dl>{lines(b.text).map((l, i) => { const [a, v] = splitPair(l); return a || v ? <div key={i}><dt>{a}</dt><dd>{v}</dd></div> : null; })}</dl>;
    case "callout": return <p className="callout">{b.text}</p>;
    case "image": return b.src ? <figure><img src={b.src} alt={b.text} />{b.text && <figcaption>{b.text}</figcaption>}</figure> : null;
    default: return <p>{b.text}</p>;
  }
}

/** One page. Text shrinks until everything fits; onOverflow reports when even that is not enough. */
export function FlyerSheet({ doc, change, onOverflow }: { doc: FlyerDoc; change?: Change<FlyerDoc>; onOverflow?: (o: boolean) => void }) {
  const { w, h } = pageSize(doc);
  const body = useRef<HTMLDivElement>(null);
  const fonts = useFonts();
  const [images, setImages] = useState(0);
  useLayoutEffect(() => {
    const el = body.current!;
    let f = doc.font;
    const over = () => el.scrollHeight > el.clientHeight + 1;
    el.style.fontSize = f + "px";
    while (over() && f > doc.font * 0.55) { f -= 0.5; el.style.fontSize = f + "px"; }
    onOverflow?.(over());
  }, [doc, fonts, images, onOverflow]);
  const wide = Math.min(w, h * 1.1) / 794;
  return (
    <div className="pages">
      <section className={`sheet flyer ${doc.theme}`} style={{ width: w, height: h, "--u": wide + "px" } as React.CSSProperties}>
        <header>
          {doc.theme === "field" && <Panorama className="view" />}
          <Dalet className="logo" edge={doc.theme === "clean" ? undefined : "#fff"} />
          <div className="titles">
            <Editable single label="שורה עליונה" className="sub" value={doc.subtitle} onChange={change && ((v) => change((d) => ({ ...d, subtitle: v }), "sub"))} />
            <Editable single label="כותרת הפלייר" className="title" placeholder="כותרת" value={doc.title} onChange={change && ((v) => change((d) => ({ ...d, title: v }), "title"))} />
          </div>
        </header>
        <div className="flyer-main">
          {doc.mark > 0 && <Dalet tone="mono" className="behind" style={{ opacity: doc.mark / 100 }} />}
          <div className="flyer-body" ref={body} onLoadCapture={() => setImages((n) => n + 1)}>{doc.blocks.map((b) => <BlockView key={b.id} b={b} />)}</div>
        </div>
        <footer><Editable single label="שורה תחתונה" value={doc.footer} onChange={change && ((v) => change((d) => ({ ...d, footer: v }), "foot"))} /></footer>
      </section>
    </div>
  );
}

export const DocSheet = ({ doc }: { doc: Doc }) => (doc.kind === "table" ? <TableSheet doc={doc} /> : <FlyerSheet doc={doc} />);
