"use client";
import { useLayoutEffect, useRef } from "react";

/** Text edited in place on the page. Read-only when onChange is missing. */
export function Editable({ value, onChange, className, placeholder, label, single, ...rest }: {
  value: string; onChange?: (v: string) => void; className?: string; placeholder?: string; label: string; single?: boolean;
} & Pick<React.HTMLAttributes<HTMLDivElement>, "onFocus" | "onKeyDown" | "onPaste">) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (el.textContent !== value) el.textContent = value;
  }, [value]);
  if (!onChange) return <div ref={ref} className={"ed " + (className ?? "")} />;
  return (
    <div {...rest} ref={ref} className={"ed on " + (className ?? "")} contentEditable="plaintext-only" suppressContentEditableWarning
      role="textbox" aria-label={label} aria-multiline={!single} data-ph={value ? undefined : placeholder}
      onInput={(e) => onChange(e.currentTarget.textContent ?? "")}
      onKeyDown={(e) => { if (single && e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } rest.onKeyDown?.(e); }} />
  );
}
