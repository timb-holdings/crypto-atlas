// Sheet 01, the relationship graph: the original's graph of every record and every
// relationship, drawn as the atlas family draws its maps. Records stand in columns
// from owners to endpoints; each line is a relationship. Drag a record to move it,
// zoom and fit from the bar, and pick a record to light up what it touches.
import { FitText } from '../kit/FitText';
import { Fragment, useEffect, useRef } from 'react';
import { Glyph } from './icons';
import { Btn, Page, SHEET_NO, useAA, type Any } from './ui';

const P = 36, NW = 196, NH = 44, GAP = 84, ROW = 56, GH = 26, GG = 34, TOP = 64;
/** columns, left to right, and the groups stacked in each */
const COLS: string[][] = [['owner'], ['ca', 'store'], ['key'], ['certificate', 'secret'], ['system'], ['endpoint']];
const SHORT: Record<string, string> = { certificate: 'CERTIFICATE', key: 'KEY', secret: 'SECRET', ca: 'AUTHORITY', store: 'KEY STORE', system: 'SYSTEM', owner: 'OWNER', endpoint: 'ENDPOINT' };
const REL_CLS: Record<string, string> = { issues: 'r-issues', backs: 'r-backs', uses: 'r-uses', holds: 'r-holds', owns: 'r-owns' };

export function graphLayout(A: Any, pos: Record<string, [number, number]> = {}) {
  const at: Record<string, { x: number; y: number }> = {}, heads: { x: number; y: number; t: string; n: number }[] = [];
  let H = TOP;
  COLS.forEach((groups, c) => {
    const x = P + c * (NW + GAP); let y = TOP;
    groups.forEach((t, gi) => {
      const list = A.items(t);
      if (!list.length && gi > 0) return;
      if (gi > 0) y += GG;
      heads.push({ x, y, t, n: list.length }); y += GH;
      list.forEach((i: Any) => { at[i.id] = { x, y }; y += ROW; });
      if (!list.length) y += ROW;
    });
    H = Math.max(H, y);
  });
  Object.keys(pos).forEach(id => { if (at[id]) at[id] = { x: pos[id][0], y: pos[id][1] }; });
  let W = P * 2 + COLS.length * NW + (COLS.length - 1) * GAP;
  Object.values(at).forEach(p => { W = Math.max(W, p.x + NW + P); H = Math.max(H, p.y + NH + 20); });
  return { at, heads, W, H: H + 70 };
}

/** an orthogonal line with rounded corners, from one record's side to the other's */
function edgePath(a: { x: number; y: number }, b: { x: number; y: number }, k: number) {
  const right = b.x >= a.x + NW / 2;
  const sx = right ? a.x + NW : a.x, tx = right ? b.x : b.x + NW, sy = a.y + NH / 2, ty = b.y + NH / 2;
  if (Math.abs(b.x - a.x) < NW) { // the same column: loop out to the right
    const ox = Math.max(a.x, b.x) + NW + 18 + (k % 4) * 5, r = 6, d = ty > sy ? 1 : -1;
    return { d: `M${a.x + NW} ${sy}H${ox - r}q${r} 0 ${r} ${r * d}V${ty - r * d}q0 ${r * d} ${-r} ${r * d}H${b.x + NW}`, lx: ox, ly: (sy + ty) / 2 };
  }
  const mx = right ? tx - GAP / 2 + (k % 5) * 4 - 8 : tx + GAP / 2 - (k % 5) * 4 + 8;
  if (Math.abs(ty - sy) < 1) return { d: `M${sx} ${sy}H${tx}`, lx: (sx + tx) / 2, ly: sy };
  const r = Math.min(6, Math.abs(ty - sy) / 2), d = ty > sy ? 1 : -1, h = right ? 1 : -1;
  return { d: `M${sx} ${sy}H${mx - r * h}q${r * h} 0 ${r * h} ${r * d}V${ty - r * d}q0 ${r * d} ${r * h} ${r * d}H${tx}`, lx: mx, ly: (sy + ty) / 2 };
}

/** the zoom that fits the graph to the sheet, as the original's graph opens fitted */
/** the zoom a map opens at, and Fit returns to: 100%, so its text stays at the 10px standard; a
 *  map wider than the sheet scrolls rather than shrinks (you can still zoom out by hand) */
export function fitZoom(_A?: Any) { return 1; }
const zoomOf = (A: Any) => A.st.gz == null ? fitZoom(A) : A.st.gz;

export function GraphSVG() {
  const { A, st, select, redraw, print } = useAA();
  const L = graphLayout(A, print ? {} : st.gpos);
  const drag = useRef<{ id: string; x0: number; y0: number; px: number; py: number; moved: boolean } | null>(null);
  const sel = st.sel && A.item(st.sel) ? st.sel : null;
  const near = new Set<string>(); const hot = new Set<string>();
  if (sel) A.relsOf(sel).forEach((r: Any) => { hot.add(r.id); near.add(r.source); near.add(r.target); });
  const vis = A.filtersOn() ? new Set(A.visible().map((i: Any) => i.id)) : null;
  const rels = A.DB.relationships.filter((r: Any) => !st.ghide[r.type] && L.at[r.source] && L.at[r.target]);
  const z = print ? 1 : zoomOf(A);
  const K = A.kpiData();
  const down = (id: string) => (e: React.PointerEvent) => { if (print) return; e.stopPropagation(); (e.currentTarget as Element).setPointerCapture?.(e.pointerId); const p = L.at[id]; drag.current = { id, x0: e.clientX, y0: e.clientY, px: p.x, py: p.y, moved: false }; };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d) return; const dx = (e.clientX - d.x0) / z, dy = (e.clientY - d.y0) / z; if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true; if (d.moved) { st.gpos[d.id] = [Math.max(4, Math.round(d.px + dx)), Math.max(TOP - 20, Math.round(d.py + dy))]; redraw(); } };
  const up = () => { const d = drag.current; drag.current = null; if (d && !d.moved) select(d.id); };
  return (
    <svg xmlns="http://www.w3.org/2000/svg" id="cgsvg" className={'cgraph' + (sel ? ' focus' : '')} viewBox={`0 0 ${L.W} ${L.H}`} width={L.W * z} height={L.H * z}
      style={print ? { maxWidth: '100%', height: 'auto' } : undefined} onPointerMove={move} onPointerUp={up} onClick={() => { if (!print && st.sel) select(null); }}>
      <rect className="bg" x={0} y={0} width={L.W} height={L.H} />
      <FitText className="figcap" x={P} y={22} w={L.W - 2 * P} text={'FIG. 1.1 · RELATIONSHIP GRAPH · ' + String(A.DB.meta.org || '').toUpperCase() + ' · ' + A.DB.items.length + ' RECORDS · ' + A.DB.relationships.length + ' RELATIONSHIPS · REV. ' + A.DB.meta.revision} />
      <FitText className="figcap t" x={P} y={38} w={L.W - 2 * P} text="Owners to endpoints, left to right; each line is a relationship" />
      {L.heads.map(h => <Fragment key={h.t}><text className="ghd" x={h.x} y={h.y + 12}>{A.configs[h.t].label.toUpperCase()} · {h.n}</text><line className="colrule" x1={h.x} y1={h.y + 17} x2={h.x + NW} y2={h.y + 17} /></Fragment>)}
      {rels.map((r: Any, k: number) => { const e = edgePath(L.at[r.source], L.at[r.target], k);
        return <g key={r.id} className={'cedge ' + REL_CLS[r.type] + (hot.has(r.id) ? ' hot' : '')}><path d={e.d} />{st.glabels || hot.has(r.id) ? <text className="elab" x={e.lx + 3} y={e.ly + 3}>{r.type}</text> : null}</g>; })}
      {A.DB.items.map((i: Any) => { const p = L.at[i.id]; if (!p) return null; const [, tone] = A.statusOf(i), urgent = K.urgentIds.has(i.id);
        return <g key={i.id} className={'cnode k-' + i.type + (st.sel === i.id ? ' sel' : '') + (near.has(i.id) ? ' near' : '') + (vis && !vis.has(i.id) ? ' faded' : '')} data-sel={i.id}
          onPointerDown={down(i.id)} onClick={e => e.stopPropagation()} style={print ? undefined : { cursor: 'grab' }}
          data-tip={A.esc('<b>' + A.esc(i.id + ' ' + i.name) + '</b><br>' + A.esc(A.configs[i.type].singular) + '<br>' + A.esc(A.statusOf(i)[0]))}>
          <rect className="nb" x={p.x} y={p.y} width={NW} height={NH} />
          {tone && tone !== 'healthy' ? <rect className={'tbar t-' + tone} x={p.x} y={p.y} width={4} height={NH} /> : null}
          <Glyph kind={i.type} x={p.x + 10} y={p.y + 12} s={18} />
          <text className="nid" x={p.x + 36} y={p.y + 17}>{i.id} · {SHORT[i.type]}</text>
          <FitText className="nname" x={p.x + 36} y={p.y + 32} w={NW - 44} text={i.name} />
          {urgent ? <text className="nflag" x={p.x + NW - 8} y={p.y + 17} textAnchor="end">!</text> : null}
        </g>; })}
      <g className="glegend" transform={`translate(${P} ${L.H - 40})`}>
        {(() => { let at = 0; // each entry as wide as its words, so a long one never runs into the next
          const items = A.RELATION_TYPES.map((t: string) => { const label = A.relationConstraints[t].source.map((s: string) => A.configs[s].singular.toLowerCase()).join(', ') + ' ' + t, x = at; at += 36 + label.length * 6.6 + 24;
            return <g key={t} className={'cedge ' + REL_CLS[t]} transform={`translate(${x} 0)`}><path d="M0 6h28" /><text x={36} y={10}>{label}</text></g>; });
          return <>{items}<g transform={`translate(${Math.max(at, 780)} 0)`}><rect className="tbar t-critical" x={0} y={0} width={4} height={12} /><text x={10} y={10}>critical</text><rect className="tbar t-warning" x={70} y={0} width={4} height={12} /><text x={80} y={10}>warning</text><text className="nflag" x={150} y={10}>!</text><text x={160} y={10}>needs attention now</text></g></>; })()}
      </g>
    </svg>);
}

export function MapSheet() {
  const { A, st, redraw, openForm, print } = useAA();
  // the first draw has no sheet to measure; fit again once it has
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fits once, when the sheet first has a size
  useEffect(() => { if (st.gz == null) redraw(); }, []);
  const zoom = (f: number | null) => { st.gz = f == null ? fitZoom(A) : Math.max(0.3, Math.min(2, Math.round(zoomOf(A) * f * 100) / 100)); redraw(); };
  return (
    <Page n={SHEET_NO.map} title="Relationship graph" wide lede={<>{A.plural(A.DB.relationships.length, 'relationship')} across {A.plural(A.DB.items.length, 'record')}: which authority issues each certificate, which key backs it, where the key is held, which systems use what, and who owns it. Pick a record to light up its relationships and open its file; drag it to move it. A record the filters leave out is greyed.</>}>
      {print ? null : <div className="mapbar bar">
        <span className="lbl">Show</span>{A.RELATION_TYPES.map((t: string) => <label key={t} className="chk"><input type="checkbox" checked={!st.ghide[t]} onChange={e => { st.ghide[t] = !e.target.checked; redraw(); }} /> {t}</label>)}
        <label className="chk"><input type="checkbox" checked={!!st.glabels} onChange={e => { st.glabels = e.target.checked; redraw(); }} /> Label every line</label>
        <span className="tabsp" />
        <Btn cls="sm" tip="Zoom out" onClick={() => zoom(1 / 1.2)}>−</Btn><span className="mono-muted" id="gzoom">{Math.round(zoomOf(A) * 100)}%</span><Btn cls="sm" tip="Zoom in" onClick={() => zoom(1.2)}>+</Btn>
        <Btn cls="sm" tip="Back to 100%, where text is at its standard size" onClick={() => zoom(null)}>100%</Btn><Btn cls="sm" onClick={() => { st.gpos = {}; st.gz = null; redraw(); }}>Reset layout</Btn>
        <Btn cls="sm pri" onClick={() => openForm('relationship', null, st.sel && A.item(st.sel) ? st.sel : undefined)}>+ Relationship</Btn></div>}
      <div className="fig"><div className="ndwrap">{A.DB.items.length ? <GraphSVG /> : <p className="mono-muted">No records yet. Add one with + Add, import a CSV, or load the example register from Settings.</p>}</div></div>
    </Page>);
}
