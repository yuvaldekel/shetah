import { readDoc, type Doc } from "./types";

async function pipe(data: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t)).arrayBuffer());
}

/** The document travels inside the link, after the #, which browsers never send to a server. */
export async function shareLink(d: Doc) {
  const slim = d.kind === "flyer" ? { ...d, blocks: d.blocks.filter((b) => b.type !== "image") } : d;
  const z = await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw"));
  let s = "";
  for (const b of z) s += String.fromCharCode(b);
  return `${location.origin}/share#${btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

export async function openLink(hash: string): Promise<Doc | null> {
  try {
    const s = atob(hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/"));
    const out = await pipe(Uint8Array.from(s, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"));
    return readDoc(JSON.parse(new TextDecoder().decode(out)));
  } catch { return null; }
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:*?"<>|]/g, "").trim() || "shetah";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
