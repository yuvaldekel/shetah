"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { exportImages } from "@/lib/export";
import type { Doc } from "@/lib/types";
import { Dalet } from "./Dalet";
import { DocSheet, Stage } from "./Sheets";

export function Viewer({ doc, note, children }: { doc: Doc; note: string; children?: React.ReactNode }) {
  const view = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="shared">
      <header className="bar"><Link href="/" className="home" aria-label="לכל המסמכים"><Dalet edge="#fff" /></Link>
        <div className="bar-name"><b>{doc.title || "ללא כותרת"}</b><span>{note}</span></div>
        <div className="bar-do"><button disabled={busy} onClick={async () => { setBusy(true); await exportImages(view.current!, doc.title); setBusy(false); }}>{busy ? "מכין…" : "תמונה"}</button>
          <button className={children ? "" : "main"} onClick={() => window.print()}>הדפסה או PDF</button>{children}</div></header>
      <main className="view" ref={view}><Stage doc={doc}><DocSheet doc={doc} /></Stage></main>
    </div>
  );
}
