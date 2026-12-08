// SVG text that fits a width: what does not fit ends in an ellipsis, measured in the font it is
// drawn in, so a long name never runs out of its box or into its neighbour. The full text stays
// in a tooltip. The measuring copy is the browser's own, so it holds for any font and platform.
// A report drawn to static markup is fitted the same way by fitTexts, before it is written out.
import { useLayoutEffect, useRef, useState, type SVGProps } from 'react';

const ELL = '…';

/** the longest start of s that, with an ellipsis and the tail kept whole, measures no more than w */
function fit(probe: SVGTextElement, s: string, w: number, tail = ''): string {
  const len = (t: string) => { probe.textContent = t + tail; return probe.getComputedTextLength(); };
  if (!(w > 0) || len(s) <= w + 0.5) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (len(s.slice(0, mid).trimEnd() + ELL) <= w + 0.5) lo = mid; else hi = mid - 1; }
  return lo ? s.slice(0, lo).trimEnd() + ELL : ELL;
}

/** a hidden copy of el beside it, to measure text in el's font */
function probeFor(el: SVGTextElement): SVGTextElement | null {
  if (!el.parentNode || typeof el.getComputedTextLength !== 'function') return null;
  const p = el.cloneNode(false) as SVGTextElement;
  p.removeAttribute('id'); p.setAttribute('visibility', 'hidden'); p.setAttribute('aria-hidden', 'true');
  el.parentNode.appendChild(p);
  return p;
}

/** text fitted to w; a tail (a count, say) is always kept whole after it */
export function FitText({ text, w, tail = '', ...p }: { text: string; w: number; tail?: string } & SVGProps<SVGTextElement>) {
  const ref = useRef<SVGTextElement>(null);
  const [shown, setShown] = useState(text);
  useLayoutEffect(() => {
    const el = ref.current, probe = el ? probeFor(el) : null;
    if (!probe) { setShown(text); return; }
    try { setShown(fit(probe, text, w, tail)); } finally { probe.remove(); }
  }, [text, w, tail]);
  return <text ref={ref} data-fit={w} data-full={text} data-tail={tail || undefined} {...p}>{shown + tail}{shown !== text ? <title>{text + tail}</title> : null}</text>;
}

/** fit every FitText in a static copy (a report), measured in place under root, then detached */
export function fitTexts(holder: HTMLElement, root: HTMLElement | null = document.body) {
  const host = root || document.body;
  holder.style.cssText = 'position:absolute;left:-100000px;top:0;visibility:hidden;width:2400px';
  host.appendChild(holder);
  try {
    holder.querySelectorAll<SVGTextElement>('text[data-fit]').forEach(el => {
      const full = el.getAttribute('data-full') || el.textContent || '', w = Number(el.getAttribute('data-fit')), tail = el.getAttribute('data-tail') || '';
      const probe = probeFor(el); if (!probe) return;
      const out = fit(probe, full, w, tail); probe.remove();
      if (out !== full) { el.textContent = out + tail; const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = full + tail; el.appendChild(t); }
    });
  } finally { holder.remove(); holder.style.cssText = ''; }
}
