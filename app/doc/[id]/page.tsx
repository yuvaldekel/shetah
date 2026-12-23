"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { Gate, useApp } from "@/components/App";
import { Editor } from "@/components/Editor";
import { Viewer } from "@/components/Viewer";
import type { Item } from "@/lib/store";

function Open({ id }: { id: string }) {
  const { store, edits } = useApp();
  const [item, set] = useState<Item | null | undefined>();
  const [error, setError] = useState("");
  const load = useCallback(() => store.get(id).then((r) => { if (r !== "same") { set(r); setError(""); } }, (e: Error) => setError(e.message)), [id, store]);
  useEffect(() => { load(); }, [load]);
  // The editor follows other people's changes by itself; the read-only page is refreshed from here.
  useEffect(() => (edits ? undefined : store.watch(load)), [edits, store, load]);
  if (error && !item) return <main className="note"><h1>המסמך לא נפתח</h1><p>{error}</p><button className="btn" onClick={load}>לנסות שוב</button></main>;
  if (item === undefined) return <main className="note" aria-busy="true" />;
  if (!item) return <main className="note"><h1>{store.shared ? "המסמך לא נמצא" : "המסמך לא נמצא במכשיר הזה"}</h1><p>{store.shared ? "ייתכן שהוא נמחק." : "מסמכים נשמרים בדפדפן שבו נוצרו. כדי להעביר מסמך למכשיר אחר, פותחים אותו שם ולוחצים על ״קישור״."}</p><Link className="btn" href="/">לכל המסמכים</Link></main>;
  return edits ? <Editor initial={item} /> : <Viewer doc={item.doc} note="צפייה בלבד" />;
}
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Gate><Open key={id} id={id} /></Gate>;
}
