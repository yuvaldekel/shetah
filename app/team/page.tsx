"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Gate, useApp } from "@/components/App";
import { Dalet } from "@/components/Dalet";
import { toast } from "@/components/Toasts";
import { ROLE_NAME, ROLES, type Member, type Role } from "@/lib/roles";
import { api } from "@/lib/store";

const ABOUT: Record<Role, string> = {
  admin: "מוסיף ומסיר אנשים, עורך ומוחק כל מסמך", editor: "יוצר ועורך מסמכים, ומוחק את מה שיצר", viewer: "צופה, מדפיס ומוריד",
};

function Team() {
  const { me } = useApp();
  const [list, set] = useState<Member[] | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const load = useCallback(async () => { const r = await api("/api/members"); if (r.status === 200) set(r.data); else toast("הרשימה לא נטענה. רעננו את הדף."); }, []);
  useEffect(() => { if (me?.role === "admin") load(); }, [me, load]);
  if (me?.role !== "admin") return <main className="note"><h1>הדף הזה פתוח למנהלים</h1><Link className="btn" href="/">לכל המסמכים</Link></main>;

  const put = async (e: string, r: Role, done: string) => {
    const x = await api("/api/members", "PUT", { email: e, role: r });
    toast(x.status === 200 ? done : x.status === 400 ? "כתובת המייל לא תקינה." : x.status === 409 ? "אי אפשר לשנות את המנהל הזה מכאן." : "השינוי לא נשמר. נסו שוב.");
    await load();
    return x.status === 200;
  };
  const remove = async (m: Member) => {
    const x = await api("/api/members", "DELETE", { email: m.email });
    toast(x.status === 200 ? `הגישה של ${m.name || m.email} הוסרה` : "ההסרה לא הצליחה. נסו שוב.", x.status === 200 ? { label: "להחזיר", run: () => { put(m.email, m.role, "הגישה הוחזרה"); } } : undefined);
    load();
  };
  return (
    <>
      <header className="bar"><Link href="/" className="home" aria-label="לכל המסמכים"><Dalet edge="#fff" /></Link><div className="bar-name"><b>צוות והרשאות</b><span>רק מי שברשימה יכול להיכנס</span></div></header>
      <main className="team">
        <form onSubmit={async (e) => { e.preventDefault(); if (list?.some((m) => m.email === email.trim().toLowerCase())) return toast("הכתובת כבר ברשימה."); if (await put(email, role, "נוסף לרשימה. עכשיו שולחים לו את כתובת האתר.")) setEmail(""); }}>
          <h1>להוסיף לפלוגה</h1>
          <label>חשבון Google<input type="email" required dir="ltr" autoComplete="off" placeholder="name@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <fieldset><legend>תפקיד</legend>{ROLES.map((r) => <label key={r} className="role"><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} /><span><b>{ROLE_NAME[r]}</b>{ABOUT[r]}</span></label>)}</fieldset>
          <button className="btn">הוספה</button>
        </form>
        <section><h2>מי בפנים{list && ` (${list.length})`}</h2>
          <ul>{list?.map((m) => { const locked = m.fixed || m.email === me.email; return (
            <li key={m.email}><div><b>{m.name || <bdi>{m.email}</bdi>}</b><span>{m.name && <><bdi>{m.email}</bdi> · </>}{m.lastSeen ? "כניסה אחרונה " + new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short" }).format(m.lastSeen) : "עוד לא נכנס/ה"}</span></div>
              {locked ? <em>{ROLE_NAME[m.role]}{m.email === me.email ? " (זה אתם)" : " קבוע"}</em> : <>
                <select aria-label={`תפקיד של ${m.name || m.email}`} value={m.role} onChange={(e) => put(m.email, e.target.value as Role, "התפקיד עודכן")}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_NAME[r]}</option>)}</select>
                <button onClick={() => remove(m)} aria-label={`הסרת ${m.name || m.email}`}>הסרה</button></>}</li>); })}</ul></section>
      </main>
    </>
  );
}
export default function Page() { return <Gate><Team /></Gate>; }
