"use client";
import Link from "next/link";
import { use } from "react";
import { Editor } from "@/components/Editor";
import { useDocs } from "@/lib/store";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const docs = useDocs();
  if (!docs) return <main className="note" aria-busy="true" />;
  const doc = docs.find((d) => d.id === id);
  if (!doc) return <main className="note"><h1>המסמך לא נמצא במכשיר הזה</h1><p>מסמכים נשמרים בדפדפן שבו נוצרו. כדי להעביר מסמך למכשיר אחר, פותחים אותו שם ולוחצים על ״קישור״.</p><Link className="btn" href="/">לכל המסמכים</Link></main>;
  return <Editor key={id} initial={doc} />;
}
