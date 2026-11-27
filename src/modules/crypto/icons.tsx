// Generic line icons for the eight record types, drawn here (no brand marks): one set for
// SVG drawings (Glyph) and the same shapes inline in tables and files (Icon).
import type { ReactNode } from 'react';

const P: Record<string, ReactNode> = {
  certificate: <><rect x="3" y="4" width="18" height="13" rx="1" /><path d="M7 8h10M7 11h6" /><circle cx="16" cy="16" r="3" /><path d="M14.5 18.5 14 22l2-1 2 1-.5-3.5" /></>,
  key: <><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M21 12v2" /></>,
  secret: <><rect x="5" y="11" width="14" height="10" rx="1" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><path d="M12 15v2" /></>,
  ca: <><path d="M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7M2 10l10-6 10 6z" /></>,
  store: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  system: <><rect x="3" y="3" width="18" height="7" rx="1" /><rect x="3" y="14" width="18" height="7" rx="1" /><path d="M7 6.5h.01M7 17.5h.01" /></>,
  owner: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.4 0 4 1.5 4.5 4" /></>,
  endpoint: <><path d="M7 2v5M17 2v5M5 7h14v4a7 7 0 0 1-14 0zM12 18v4" /></>
};

/** an icon inside an SVG drawing, top left at x, y */
export function Glyph({ kind, x, y, s = 16, cls }: { kind: string; x: number; y: number; s?: number; cls?: string }) {
  return <g className={'gl' + (cls ? ' ' + cls : '')} transform={`translate(${x} ${y}) scale(${s / 24})`}>{P[kind] || P.system}</g>;
}
/** an icon inline with text */
export function Icon({ kind, size = 12 }: { kind: string; size?: number }) {
  return <svg className="gli" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{P[kind] || P.system}</svg>;
}
