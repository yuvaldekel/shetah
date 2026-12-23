import { useId } from "react";

/** The company's letter, drawn as a window onto the field. Everything on the site reuses this drawing. */
export const LETTER = "M58 24H392L378 160H352L374 424H206L228 206Q231 160 186 160H26Z";

const dusk = {
  sky0: "#27474e", sky1: "#d9803f", sky2: "#f8d58d", sun: "#fff1c4", far: "#b8754a", mid: "#7d5637",
  cliff: "#55492c", ground: "#76803f", shade: "#4b5a2c", road: "#ecc98a", tree: "#1f2b1a", edge: "#1a2116",
};
const mono: typeof dusk = {
  sky0: "#a9b09d", sky1: "#ccd1c2", sky2: "#e6e8de", sun: "#ffffff", far: "#bcc2b0", mid: "#a0a893",
  cliff: "#838c74", ground: "#a3ab94", shade: "#858e76", road: "#e6e8de", tree: "#4c5540", edge: "#3a432f",
};

const Cypress = ({ x, y, h, c }: { x: number; y: number; h: number; c: string }) => (
  <path fill={c} d={`M${x} ${y - h}C${x + h * 0.17} ${y - h * 0.6} ${x + h * 0.16} ${y - h * 0.2} ${x + h * 0.03} ${y - h * 0.08}V${y}H${x - h * 0.03}V${y - h * 0.08}C${x - h * 0.16} ${y - h * 0.2} ${x - h * 0.17} ${y - h * 0.6} ${x} ${y - h}Z`} />
);

const Soldier = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g transform={`translate(${x} ${y})`} stroke={c} fill={c} strokeLinecap="round">
    <circle cx="0" cy="-27" r="3.6" />
    <path d="M-4-29Q0-34 4.4-28.4Z" stroke="none" />
    <rect x="2" y="-23" width="7" height="11" rx="2.4" stroke="none" />
    <path d="M0-22V-11M0-11L-5 0M0-11L4.5 0" strokeWidth="4" fill="none" />
    <path d="M-9-13L4-19" strokeWidth="1.8" />
  </g>
);

function Field({ p, sky, march = true }: { p: typeof dusk; sky: string; march?: boolean }) {
  return (
    <>
      <rect width="400" height="440" fill={`url(#${sky})`} />
      <circle cx="262" cy="98" r="46" fill={p.sun} opacity=".25" />
      <circle cx="262" cy="98" r="29" fill={p.sun} />
      <path fill={p.far} d="M0 112L40 92L78 104L120 78L160 100L205 92L240 118L290 104L330 84L400 100V240H0Z" />
      <path fill={p.mid} d="M0 126C60 112 110 118 170 122S270 142 310 126S370 112 400 118V280H0Z" />
      <path fill={p.cliff} d="M0 146C70 136 140 138 200 146L238 152L250 176L290 182L306 160L340 152L400 142V320H0Z" />
      <path fill={p.ground} d="M190 214C250 190 330 202 400 186V440H190Z" />
      <path fill={p.shade} d="M190 300C250 270 280 330 400 280V440H190Z" />
      <path fill={p.road} d="M300 200C330 222 268 240 276 268C284 300 338 310 326 352C318 382 268 400 252 440H346C350 404 372 384 366 344C358 300 298 292 294 264C292 244 330 226 306 200Z" />
      <Cypress x={248} y={282} h={84} c={p.tree} />
      <Cypress x={350} y={262} h={66} c={p.tree} />
      <Cypress x={334} y={250} h={44} c={p.tree} />
      <Cypress x={236} y={382} h={104} c={p.tree} />
      {march && [74, 104, 134, 164].map((x, i) => <Soldier key={x} x={x} y={[142, 140.5, 140, 141][i]} c={p.tree} />)}
    </>
  );
}

const Sky = ({ id, p }: { id: string; p: typeof dusk }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset=".04" stopColor={p.sky0} /><stop offset=".2" stopColor={p.sky1} /><stop offset=".32" stopColor={p.sky2} />
  </linearGradient>
);

const useSvgId = () => "d" + useId().replace(/[^a-zA-Z0-9]/g, "");

export function Dalet({ tone = "dusk", className, style, edge }: {
  tone?: "dusk" | "mono"; className?: string; style?: React.CSSProperties; edge?: string;
}) {
  const id = useSvgId();
  const p = tone === "dusk" ? dusk : mono;
  return (
    <svg viewBox="8 8 402 432" className={className} style={style} aria-hidden="true">
      <defs><clipPath id={id + "c"}><path d={LETTER} /></clipPath><Sky id={id + "s"} p={p} /></defs>
      <g clipPath={`url(#${id}c)`}><Field p={p} sky={id + "s"} /></g>
      <path d={LETTER} fill="none" stroke={edge ?? p.edge} strokeWidth="11" strokeLinejoin="round" />
    </svg>
  );
}

/** A wide crop of the same view, for flyer headers. */
export function Panorama({ className }: { className?: string }) {
  const id = useSvgId();
  return (
    <svg viewBox="0 20 400 150" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs><Sky id={id} p={dusk} /></defs><Field p={dusk} sky={id} march={false} />
    </svg>
  );
}

export const Emblem = () => (
  <div className="emblem"><Dalet /><b>שבוע שטח</b><span>פלוגה ד׳</span></div>
);
