import { toast } from "@/components/Toasts";
import { download } from "./share";

/** Turns every page inside root into a PNG, and shares or downloads them. */
export async function exportImages(root: HTMLElement, title: string) {
  try {
    const { toBlob } = await import("html-to-image");
    const sheets = [...root.querySelectorAll<HTMLElement>(".sheet")];
    const files: File[] = [];
    for (const [i, el] of sheets.entries()) {
      const b = await toBlob(el, { pixelRatio: 2, width: el.offsetWidth, height: el.offsetHeight, style: { margin: "0", boxShadow: "none" } });
      if (!b) throw new Error("empty image");
      const name = (title || "שבוע שטח").replace(/[\\/:*?"<>|]/g, "");
      files.push(new File([b], `${name}${sheets.length > 1 ? ` ${i + 1}` : ""}.png`, { type: "image/png" }));
    }
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
      try { await navigator.share({ files }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    files.forEach((f) => download(f, f.name));
  } catch { toast("יצירת התמונה נכשלה. אפשר להשתמש ב״הדפסה או PDF״."); }
}
