import { uid, type Row, type TableDoc } from "./types";

export const emptyRow = (): Row => ({ id: uid(), cells: {} });
export const setCell = (d: TableDoc, row: string, col: string, v: string): TableDoc =>
  ({ ...d, rows: d.rows.map((r) => (r.id === row ? { ...r, cells: { ...r.cells, [col]: v } } : r)) });

export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Splits text copied from Excel or Sheets into cells, honouring quoted cells that hold line breaks. */
export function parseTsv(text: string) {
  const out: string[][] = [[""]];
  let q = false;
  const s = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  for (let i = 0; i < s.length; i++) {
    const row = out[out.length - 1], c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') q = false;
      else row[row.length - 1] += c;
    } else if (c === '"' && row[row.length - 1] === "" && /"(\t|\n|$)/.test(s.slice(i + 1))) q = true;
    else if (c === "\t") row.push("");
    else if (c === "\n") out.push([""]);
    else row[row.length - 1] += c;
  }
  return out;
}

/** Fills cells from the given one onward, adding rows and columns when the pasted block is larger. */
export function pasteAt(d: TableDoc, rowId: string, colId: string, block: string[][]): TableDoc {
  const r0 = d.rows.findIndex((r) => r.id === rowId), c0 = d.cols.findIndex((c) => c.id === colId);
  if (r0 < 0 || c0 < 0) return d;
  const cols = [...d.cols], rows = d.rows.map((r) => ({ ...r, cells: { ...r.cells } }));
  const width = Math.min(30, c0 + Math.max(...block.map((b) => b.length)));
  while (cols.length < width) cols.push({ id: uid(), name: `עמודה ${cols.length + 1}`, type: "text", w: 3 });
  block.slice(0, 1000 - r0).forEach((line, i) => {
    rows[r0 + i] ??= emptyRow();
    line.forEach((v, j) => { const c = cols[c0 + j]; if (c) rows[r0 + i].cells[c.id] = c.type === "check" ? (/^(v|x|✓|✔|1|true|כן)$/i.test(v.trim()) ? "1" : "") : v; });
  });
  return { ...d, cols, rows };
}
