"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DocSheet, Stage } from "@/components/Sheets";
import { toast } from "@/components/Toasts";
import { openLink } from "@/lib/share";
import { copyOf, saveDoc } from "@/lib/store";
import type { Doc } from "@/lib/types";

export default function Page() {
  const [doc, set] = useState<Doc | null | undefined>();
  const router = useRouter();
  useEffect(() => {
    const load = () => { openLink(location.hash).then(set); };
    load();
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, []);
  if (doc === undefined) return <main className="note" aria-busy="true" />;
  if (!doc) return <main className="note"><h1>הקישור לא תקין</h1><p>כנראה שחלק ממנו נחתך בדרך. בקשו מהשולח להעתיק אותו שוב.</p><Link className="btn" href="/">לדף הבית</Link></main>;
  const keep = () => { const c = copyOf(doc); if (saveDoc(c)) router.push(`/doc/${c.id}`); else toast("האחסון בדפדפן מלא. מחקו מסמך ונסו שוב."); };
  return (
    <div className="shared">
      <header className="bar"><div className="bar-name"><b>{doc.title}</b><span>קיבלתם עותק לצפייה</span></div>
        <div className="bar-do"><button onClick={() => window.print()}>הדפסה או PDF</button><button className="main" onClick={keep}>לשמור ולערוך</button></div></header>
      <main className="view"><Stage doc={doc}><DocSheet doc={doc} /></Stage></main>
    </div>
  );
}
