import { uid, type Block, type BlockType, type ColType, type Doc, type FlyerDoc, type TableDoc } from "./types";

const base = () => ({
  id: uid(), subtitle: "שבוע שטח · פלוגה ד׳", footer: "פלוגה ד׳ · שבוע שטח", updated: Date.now(), paper: "A4" as const, mark: 26,
});

type C = [name: string, w?: number, type?: ColType];
function table(title: string, cols: C[], rows: number, extra: Partial<TableDoc> = {}, firstCol: string[] = []): TableDoc {
  const cs = cols.map(([name, w = 3, type = "text"]) => ({ id: uid(), name, w, type }));
  return {
    ...base(), kind: "table", title, landscape: true, cols: cs,
    rows: Array.from({ length: Math.max(rows, firstCol.length) }, (_, i) => ({
      id: uid(), cells: Object.fromEntries(cs.map((c, j) => [c.id, j === 0 ? firstCol[i] ?? "" : ""])),
    })),
    numbered: true, showDate: true, date: "", fill: true, rowPx: 34, font: 14, ...extra,
  };
}
type B = [BlockType, string];
const flyer = (title: string, blocks: B[], extra: Partial<FlyerDoc> = {}): FlyerDoc => ({
  ...base(), kind: "flyer", title, landscape: false, theme: "field", font: 18,
  blocks: blocks.map(([type, text]): Block => ({ id: uid(), type, text })), ...extra,
});
const pairs = (...labels: string[]) => labels.map((l) => l + "\t").join("\n");

export type Template = { name: string; about: string; make: () => Doc };

/* To add a template, add a line here. */
export const tables: Template[] = [
  { name: "טבלה ריקה", about: "שלוש עמודות, מתחילים לכתוב", make: () => table("טבלה חדשה", [["עמודה 1"], ["עמודה 2"], ["עמודה 3"]], 10) },
  { name: "חובש ונהג חירום", about: "זמן, פרטי נהג, פרטי חובש", make: () => table("פרטי חובש־נהג חירום", [["זמן", 1, "time"], ["פרטי נהג", 3], ["פרטי חובש", 3]], 10) },
  { name: "רשימת שמירות", about: "משעה עד שעה, עמדה ושומרים", make: () => table("רשימת שמירות", [["משעה", 1, "time"], ["עד שעה", 1, "time"], ["עמדה", 2], ["שומר א׳", 3], ["שומר ב׳", 3]], 12) },
  { name: "לו״ז יומי", about: "שעה, פעילות, מיקום ואחראי", make: () => table("לו״ז יומי", [["שעה", 1, "time"], ["פעילות", 4], ["מיקום", 2], ["אחראי", 2], ["הערות", 3]], 14) },
  { name: "נוכחות", about: "סימון לבוקר, צהריים וערב", make: () => table("מצבת נוכחות", [["שם מלא", 4], ["צוות", 1], ["בוקר", 1, "check"], ["צהריים", 1, "check"], ["ערב", 1, "check"], ["הערות", 3]], 24, { landscape: false, font: 13, rowPx: 28 }) },
  { name: "ציוד וחתימות", about: "פריט, כמות, מקבל והחזרה", make: () => table("ציוד וחתימות", [["פריט", 3], ["כמות", 1], ["שם המקבל", 3], ["חתימה", 2], ["הוחזר", 1, "check"]], 14) },
];
export const flyers: Template[] = [
  { name: "פלייר ריק", about: "כותרת ופסקה", make: () => flyer("כותרת הפלייר", [["text", "כאן כותבים את המידע."]]) },
  { name: "דף מידע לשבוע", about: "זמנים, אנשי קשר ודגשים", make: () => flyer("כל מה שצריך לדעת", [
    ["heading", "זמנים ומקומות"], ["info", pairs("יציאה", "נקודת מפגש", "חזרה")],
    ["heading", "אנשי קשר"], ["info", pairs("מפקד הפלוגה", "חובש", "נהג חירום")],
    ["callout", "כאן כותבים את הדגש הכי חשוב."]]) },
  { name: "רשימת ציוד אישי", about: "מה אורזים לשטח", make: () => flyer("מה אורזים לשטח", [
    ["heading", "על הגוף"], ["list", "מדים ונעליים\nחוגר ודסקיות\nשעון"],
    ["heading", "בתיק"], ["list", "שק שינה\nגרביים ולבנים להחלפה\nשכבה חמה\nכלי רחצה\nפנס ראש וסוללות"],
    ["callout", "עוברים על הרשימה ומסמנים לפני היציאה."]], { theme: "clean" }) },
  { name: "הודעה לפלוגה", about: "מסר אחד, גדול וברור", make: () => flyer("הודעה לפלוגה", [["text", "כאן כותבים את ההודעה."], ["info", pairs("מתי", "איפה", "מה מביאים")]], { theme: "night", font: 24 }) },
];
