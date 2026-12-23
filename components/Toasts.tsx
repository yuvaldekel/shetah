"use client";
import { useEffect, useState } from "react";

type Toast = { text: string; action?: { label: string; run: () => void } };
let show: (t: Toast) => void = () => {};
export const toast = (text: string, action?: Toast["action"]) => show({ text, action });

export function Toasts() {
  const [t, set] = useState<Toast | null>(null);
  useEffect(() => { show = set; }, []);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => set(null), t.action ? 8000 : 4000);
    return () => clearTimeout(id);
  }, [t]);
  return (
    <div className="toasts" role="status">
      {t && <div className="toast">{t.text}{t.action && <button onClick={() => { t.action!.run(); set(null); }}>{t.action.label}</button>}</div>}
    </div>
  );
}
