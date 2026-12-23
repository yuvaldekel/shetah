"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <main className="note"><h1>משהו השתבש</h1><p>נסו שוב. אם זה חוזר, ספרו למנהל האתר.</p><button className="btn" onClick={reset}>לנסות שוב</button></main>;
}
