"use client";
import { signIn, signOut } from "next-auth/react";
import { createContext, useContext, useEffect, useState } from "react";
import type { Me } from "@/lib/roles";
import { localStore, teamStore } from "@/lib/store";
import { Emblem } from "./Dalet";

type Ctx = { team: boolean; me: Me | null; email: string };
const C = createContext<Ctx>({ team: false, me: null, email: "" });
export const AppProvider = ({ value, children }: { value: Ctx; children: React.ReactNode }) => <C.Provider value={value}>{children}</C.Provider>;
export function useApp() {
  const c = useContext(C);
  return { ...c, store: c.team ? teamStore : localStore, edits: !c.team || (!!c.me && c.me.role !== "viewer") };
}

/** Shows its content to members, and the sign-in screen to everyone else. The server checks every request as well. */
export function Gate({ children }: { children: React.ReactNode }) {
  const { team, me, email } = useApp();
  const [error, setError] = useState("");
  useEffect(() => { setError(new URLSearchParams(location.search).get("error") ?? ""); }, []);
  if (!team || me) return children;
  const denied = !!email || error === "AccessDenied";
  return (
    <main className="login"><Emblem />
      <div><h1>{denied ? "לחשבון הזה אין עדיין גישה" : "כניסה לפלוגה ד׳"}</h1>
        <p>{denied ? <>{email && <bdi>{email}</bdi>} בקשו ממנהל האתר להוסיף את כתובת ה־Gmail שלכם, או היכנסו עם חשבון אחר.</> : error ? "הכניסה לא הושלמה. נסו שוב." : "האתר פתוח רק למי שהוזמן."}</p>
        <button className="btn" onClick={async () => { if (email) await signOut({ redirect: false }); signIn("google", { callbackUrl: location.pathname }); }}>{denied ? "כניסה עם חשבון אחר" : "כניסה עם Google"}</button></div>
    </main>
  );
}
