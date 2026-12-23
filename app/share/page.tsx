"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/App";
import { toast } from "@/components/Toasts";
import { Viewer } from "@/components/Viewer";
import { openLink } from "@/lib/share";
import { copyOf, PROBLEM } from "@/lib/store";
import type { Doc } from "@/lib/types";

export default function Page() {
  const { store, edits } = useApp();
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
  const keep = async () => { const c = copyOf(doc), r = await store.save(c, null, true); if (r.ok) router.push(`/doc/${c.id}`); else toast(PROBLEM[r.why]); };
  return <Viewer doc={doc} note="קיבלתם עותק לצפייה">{edits && <button className="main" onClick={keep}>לשמור ולערוך</button>}</Viewer>;
}
