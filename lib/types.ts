export type ColType = "text" | "time" | "check";
export type Col = { id: string; name: string; type: ColType; w: number };
export type Row = { id: string; cells: Record<string, string> };
export type Paper = "A3" | "A4" | "A5";

type Base = {
  id: string; title: string; subtitle: string; footer: string; updated: number;
  paper: Paper; landscape: boolean;
  /** Strength of the letter behind the content, 0-60 percent. */
  mark: number;
};
export type TableDoc = Base & {
  kind: "table"; cols: Col[]; rows: Row[]; numbered: boolean; showDate: boolean; date: string;
  fill: boolean; rowPx: number; font: number;
};
export type BlockType = "heading" | "text" | "list" | "info" | "callout" | "image";
/** list: one item per line. info: one "label<TAB>value" per line. image: src is a data URL, text is the caption. */
export type Block = { id: string; type: BlockType; text: string; src?: string };
export type FlyerTheme = "field" | "clean" | "night";
export type FlyerDoc = Base & { kind: "flyer"; theme: FlyerTheme; font: number; blocks: Block[] };
export type Doc = TableDoc | FlyerDoc;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

const MM = 96 / 25.4;
const SIZES: Record<Paper, [number, number]> = { A3: [297, 420], A4: [210, 297], A5: [148, 210] };
export function pageSize(d: Doc) {
  const [s, l] = SIZES[d.paper];
  const [wmm, hmm] = d.landscape ? [l, s] : [s, l];
  return { wmm, hmm, w: Math.round(wmm * MM), h: Math.round(hmm * MM) };
}

/* Shared links and backup files come from outside, so every field is rebuilt rather than trusted. */
const str = (v: unknown, max = 5000) => (typeof v === "string" ? v.replaceAll("\0", "").slice(0, max) : "");
const num = (v: unknown, lo: number, hi: number, def: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
const pick = <T extends string>(v: unknown, all: readonly T[], def: T) => (all.includes(v as T) ? (v as T) : def);
const arr = (v: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object").slice(0, max) : [];

export function readDoc(raw: unknown): Doc | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const base = {
    id: str(r.id, 40).replace(/[^a-z0-9]/gi, "") || uid(),
    title: str(r.title, 300), subtitle: str(r.subtitle, 300), footer: str(r.footer, 300),
    updated: num(r.updated, 0, 8e15, Date.now()),
    paper: pick(r.paper, ["A3", "A4", "A5"] as const, "A4"), landscape: r.landscape === true, mark: num(r.mark, 0, 60, 26),
  };
  if (r.kind === "table") {
    const cols = arr(r.cols, 30).map((c): Col => ({
      id: str(c.id, 40) || uid(), name: str(c.name, 200), type: pick(c.type, ["text", "time", "check"] as const, "text"), w: num(c.w, 1, 10, 3),
    }));
    if (!cols.length) return null;
    const rows = arr(r.rows, 1000).map((x): Row => {
      const cells = (x.cells && typeof x.cells === "object" ? x.cells : {}) as Record<string, unknown>;
      return { id: str(x.id, 40) || uid(), cells: Object.fromEntries(cols.map((c) => [c.id, str(cells[c.id])])) };
    });
    return {
      ...base, kind: "table", cols, rows, numbered: r.numbered !== false, showDate: r.showDate !== false, date: str(r.date, 60),
      fill: r.fill !== false, rowPx: num(r.rowPx, 22, 90, 34), font: num(r.font, 9, 24, 14),
    };
  }
  if (r.kind === "flyer") {
    return {
      ...base, kind: "flyer", theme: pick(r.theme, ["field", "clean", "night"] as const, "field"), font: num(r.font, 10, 30, 18),
      blocks: arr(r.blocks, 100).map((b): Block => {
        const src = typeof b.src === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(b.src) ? b.src : undefined;
        return { id: str(b.id, 40) || uid(), type: pick(b.type, ["heading", "text", "list", "info", "callout", "image"] as const, "text"), text: str(b.text), src };
      }),
    };
  }
  return null;
}
