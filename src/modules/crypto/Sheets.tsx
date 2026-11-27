// Sheets 02 to 13: the estate overview, the register, the eight analyses and the risk
// model, each as the original draws it, in the atlas family's sheets.
import { Icon } from './icons';
import { Band, Btn, Go, Owners, Page, Ref, Refs, SHEET_NO, SortTable, Status, Tab, TAB_NAME, Tiles, Tone, useAA, type Any, type Col } from './ui';

const s = (v: Any) => String(v ?? '').toLowerCase();

/** the original's record table: ID, name, entity, algorithm, expiry or finding, status, owner */
export function RecTable({ k, rows, reasons, compact, def, rank }: { k: string; rows: Any[]; reasons?: Record<string, string>; compact?: boolean; def?: { k: string; d: number }; rank?: boolean }) {
  const { A } = useAA();
  const cols: Col[] = rank ? [['order', 'Rank', 'r', r => rows.indexOf(r), r => rows.indexOf(r) + 1]] : [];
  cols.push(['id', 'Record ID', 'nw mono-muted', r => r.id, r => r.id],
    ['name', 'Name or subject', '', r => s(r.name), r => <>{r.name}{s(r.fields.wildcard) === 'yes' ? <> <span className="tone">WILDCARD</span></> : null}</>]);
  if (!compact) cols.push(['type', 'Entity', 'nw', r => A.entityTypes.indexOf(r.type), r => <span className="nw"><Icon kind={r.type} /> {A.configs[r.type].singular}</span>]);
  cols.push(['alg', 'Algorithm', 'nw', r => s(r.fields.algorithm) + String(r.fields.size || '').padStart(6, '0'), r => r.fields.algorithm ? <>{r.fields.algorithm}{r.fields.size ? <span className="mono-muted"> / {r.fields.size}</span> : null}</> : <span className="mono-muted">·</span>]);
  if (reasons) cols.push(['f', 'Finding', '', r => reasons[r.id] || '', r => reasons[r.id]]);
  else cols.push(['exp', 'Expires', 'nw', r => r.fields.notAfter || '9999', r => r.fields.notAfter ? A.fmtD(r.fields.notAfter) : <span className="mono-muted">·</span>]);
  cols.push(['st', 'Status', 'nw', r => A.statusOf(r)[0], r => <Status item={r} />], ['own', 'Owner', '', r => A.owners(r.id).map((o: Any) => o.name).join(' ') || '~', r => <Owners id={r.id} />]);
  return <SortTable k={k} cols={cols} rows={rows} rowAttrs={r => ({ id: r.id })} def={def} />;
}

/** the original's expiry runway: expired, then ten-day groups to 90 days */
export function Runway() {
  const { A, go, print } = useAA();
  const K = A.kpiData();
  const groups = [{ label: 'Expired', min: -Infinity, max: -1 }, ...Array.from({ length: 9 }, (_, i) => ({ label: `${i * 10 + 1} to ${(i + 1) * 10} days`, min: i * 10 + (i === 0 ? 0 : 1), max: (i + 1) * 10 }))];
  const counts = groups.map(g => K.certs.filter((c: Any) => { const d = A.daysUntil(c.fields.notAfter); return d !== null && d >= g.min && d <= g.max; }).length);
  const max = Math.max(3, ...counts), W = 560, H = 150, bw = 44, gap = 10, x0 = 30;
  return <div className="runway">
    <svg className="rwy" viewBox={`0 0 ${W} ${H + 34}`} width={W} height={H + 34} style={print ? { maxWidth: '100%', height: 'auto' } : undefined}>
      {[0, 0.5, 1].map(f => <g key={f}><line className="grid" x1={x0 - 6} y1={10 + H - f * H} x2={W - 4} y2={10 + H - f * H} /><text className="ax" x={x0 - 10} y={14 + H - f * H} textAnchor="end">{Math.round(f * max)}</text></g>)}
      {groups.map((g, i) => { const h = Math.max(2, counts[i] / max * H), x = x0 + i * (bw + gap);
        return <g key={g.label} className={'bar ' + (i === 0 ? 'b-exp' : i < 4 ? 'b-soon' : 'b-ok') + (counts[i] ? '' : ' empty')} onClick={print ? undefined : () => go('expiry')} style={print ? undefined : { cursor: 'pointer' }}
          data-tip={A.esc(g.label + ': ' + A.plural(counts[i], 'certificate'))}><rect x={x} y={10 + H - h} width={bw} height={h} />{counts[i] ? <text className="bc" x={x + bw / 2} y={6 + H - h} textAnchor="middle">{counts[i]}</text> : null}</g>; })}
      {[['EXPIRED', 0], ['30 DAYS', 3], ['60 DAYS', 6], ['90 DAYS', 9]].map(([t, i]) => <text key={t} className="ax" x={x0 + (+i) * (bw + gap) + bw / 2} y={H + 28} textAnchor="middle">{t}</text>)}
    </svg>
    <div className="rwyl"><span><i className="sw b-exp" /> {K.expired.length} expired</span><span><i className="sw b-soon" /> {K.soon.length} within 30 days</span><span className="mono-muted">{A.plural(K.certs.length, 'certificate')} in all</span></div>
  </div>;
}

export function OverviewSheet() {
  const { A, st, redraw, go } = useAA();
  const K = A.kpiData();
  const tabs: [string, string, Any[]][] = [['attention', 'Needs attention', A.DB.items.filter((i: Any) => K.urgentIds.has(i.id))], ['certificates', 'Certificates', K.certs], ['all', 'All assets', A.DB.items]];
  const cur = tabs.find(t => t[0] === st.wtab) || tabs[0];
  const active = A.analyses.filter((a: Any) => A.F(a.id).length).length;
  return (
    <Page n={SHEET_NO.overview} title="Estate overview" lede="A current view of your cryptographic assets, dependencies and risk.">
      <Tiles list={[['Total assets', String(A.DB.items.length).padStart(2, '0'), false, <>Across {A.entityTypes.length} entity types</>],
        ['Expiring within 30 days', <>{String(K.soon.length).padStart(2, '0')}{K.soon.length ? <> <Tone text="ACTION REQUIRED" tone="warning" /></> : null}</>, K.soon.length > 0, <span className={K.expired.length ? 'bad' : ''}>{K.expired.length} already expired</span>],
        ['At-risk assets', String(K.riskIds.size).padStart(2, '0'), K.riskIds.size > 0, <span className={K.urgentIds.size ? 'bad' : ''}>{K.urgentIds.size} require attention</span>],
        ['Ownership coverage', K.ownershipPct + '%', K.ownershipPct < 100, <>{A.F('ownerless').length} items without an owner</>]]} />
      <div className="ovgrid">
        <div className="fig"><Tab n="2.1" title="Certificate expiry runway" cap={<>The next 90 days. <Go view="expiry">View the analysis</Go></>} /><Runway /></div>
        <div className="fig"><Tab n="2.2" title="Risk signals" cap={<>{active} of 8 analyses have findings. <Go view="analyses">View all 8 analyses</Go></>} />
          <div className="signals">{(['weak', 'rotation', 'ownerless', 'quantum'] as string[]).map(id => { const a = A.analyses.find((x: Any) => x.id === id);
            return <button key={id} type="button" className="sig" onClick={() => go(id)}><span className="sigi"><b>{a.name}</b><small>{id === 'quantum' ? 'Harvest-now, decrypt-later exposure' : a.detail}</small></span><span className={'sigc' + (A.F(id).length ? ' t-' + a.severity : '')}>{A.F(id).length}</span><span className="mono-muted">›</span></button>; })}</div></div>
      </div>
      <div className="fig"><Tab n="2.3" title="Asset watchlist" cap={<>Pick a record to open its file. <Go view="register">Open the register</Go></>} />
        <div className="subtabs">{tabs.map(t => <button key={t[0]} type="button" aria-pressed={cur[0] === t[0]} onClick={() => { st.wtab = t[0]; redraw(); }}>{t[1]} <span className="mono-muted">{t[2].length}</span></button>)}</div>
        <RecTable k={'watch-' + cur[0]} rows={cur[2]} compact /></div>
    </Page>);
}

export function RegisterSheet() {
  const { A, st, redraw, exportDialog, print } = useAA();
  const rows = A.visible();
  const n = (t: string) => A.items(t).length;
  return (
    <Page n={SHEET_NO.register} title="Cryptographic register" wide lede={<>{A.plural(A.DB.items.length, 'metadata record')} across {A.entityTypes.length} entity types. Metadata only: no private keys and no secret values.</>}>
      {print ? null : <><div className="subtabs"><button type="button" aria-pressed={!st.etype} onClick={() => { st.etype = ''; redraw(); }}>All <span className="mono-muted">{A.DB.items.length}</span></button>
        {A.entityTypes.map((t: string) => <button key={t} type="button" aria-pressed={st.etype === t} onClick={() => { st.etype = t; redraw(); }}><Icon kind={t} /> {A.configs[t].label} <span className="mono-muted">{n(t)}</span></button>)}</div>
        <div className="subtabs">{A.STATUS_FILTERS.map(([k, l]: string[]) => <button key={k} type="button" aria-pressed={(st.status || '') === k} onClick={() => { st.status = k; redraw(); }}>{l}</button>)}
          <span className="tabsp" /><Btn cls="sm" onClick={() => exportDialog('csv:' + (st.etype || 'certificate'))}>Export</Btn></div></>}
      <div className="fig"><RecTable k="register" rows={rows} def={{ k: 'name', d: 1 }} />
        <p className="mono-muted">{rows.length === A.DB.items.length ? A.plural(rows.length, 'record') : rows.length + ' of ' + A.plural(A.DB.items.length, 'record') + ' shown'}</p></div>
    </Page>);
}

export function AnalysesSheet() {
  const { A, go } = useAA();
  return (
    <Page n={SHEET_NO.analyses} title="Risk analyses" lede="Eight perspectives on the cryptographic estate. Each sheet that follows lists what the analysis finds, worked out from the register by the rules on Sheet S.">
      <div className="agrid">{A.analyses.map((a: Any) => <button key={a.id} type="button" className="acard" onClick={() => go(a.id)}>
        <span className="sn">SHEET {SHEET_NO[a.id]}</span><b>{a.name}</b><small>{a.detail}</small>
        <span className={'anum' + (A.F(a.id).length ? ' t-' + a.severity : '')}>{A.F(a.id).length}<small>{a.id === 'ca' ? 'authorities' : 'findings'}</small></span></button>)}</div>
    </Page>);
}

/** one analysis, as the original's analysis view */
export function AnalysisSheet({ id }: { id: string }) {
  const { A, go, select, exportDialog, print } = useAA();
  const a = A.analyses.find((x: Any) => x.id === id), F = A.F(id);
  const reasons = Object.fromEntries(F.map((f: Any) => [f.item.id, f.reason]));
  const certs = A.items('certificate');
  return (
    <Page n={SHEET_NO[id]} title={a.name} lede={a.detail + '.'}>
      <div className="abar"><Tone text={F.length + ' ' + (id === 'ca' ? 'AUTHORITIES' : 'FINDINGS')} tone={F.length ? a.severity : 'healthy'} />
        {id === 'quantum' ? <span className="mono-muted">Ranked by sensitivity × retention years. Higher scores indicate greater harvest-now, decrypt-later (HNDL) exposure.</span> : null}
        {id === 'weak' && !print ? <Btn cls="sm" onClick={() => go('settings')}>Edit rules</Btn> : null}
        {print ? null : <><span className="tabsp" /><Btn cls="sm" onClick={() => exportDialog('findings')}>Export</Btn><Btn cls="sm" onClick={() => go('analyses')}>All analyses</Btn></>}</div>
      {id === 'expiry' ? <div className="fig"><Tab n={SHEET_NO[id] + '.1'} title="Certificate expiry timeline" cap="A 90-day horizon." /><Runway /></div> : null}
      {id === 'ca' ? <div className="cacards">{A.items('ca').map((ca: Any) => { const issued = A.DB.relationships.filter((r: Any) => r.type === 'issues' && r.source === ca.id).length;
        return <button key={ca.id} type="button" className={'cacard' + (A.st.sel === ca.id ? ' sel' : '')} onClick={() => select(ca.id)}><span className="mono-muted">{ca.id}</span><b>{ca.name}</b>
          <span className="anum">{certs.length ? Math.round(issued / certs.length * 100) : 0}%</span><small>{A.plural(issued, 'certificate')} · {A.plural(A.blastRadius(ca.id).length, 'dependent record')}</small></button>; })}</div> : null}
      <div className="fig"><Tab n={SHEET_NO[id] + (id === 'expiry' || id === 'ca' ? '.2' : '.1')} title={id === 'ca' ? 'Issuing authorities' : 'Affected records'} cap={id === 'quantum' ? 'In priority order.' : 'From the live register.'} />
        <RecTable k={'an-' + id} rows={F.map((f: Any) => f.item)} reasons={reasons} rank={id === 'quantum' || id === 'ca' || id === 'expiry'} def={id === 'quantum' || id === 'ca' || id === 'expiry' ? { k: 'order', d: 1 } : undefined} /></div>
    </Page>);
}
export const analysisSheets = Object.fromEntries(Object.keys(TAB_NAME).map(id => [id, () => <AnalysisSheet id={id} />]));

/** Sheet 13: the original's risk model, which its answers stand on, drawn as a sheet */
export function RiskSheet() {
  const { A, exportDialog, print } = useAA();
  const R = A.risk(), S = R.summary;
  const cols: Col[] = [['id', 'Record', '', r => r.id, r => <><Icon kind={r.type} /><Ref id={r.id} /></>],
    ['score', 'Score', 'r', r => r.score, r => <b>{r.score}</b>], ['band', 'Band', 'nw', r => ['Low', 'Moderate', 'High', 'Critical'].indexOf(r.band), r => <Band b={r.band} />],
    ['li', 'L × I', 'nw', r => r.likelihood * r.impact, r => <span data-tip={A.esc('Likelihood ' + r.likelihood + ' of 5; impact ' + r.impact + ' of 5: ' + r.impactBasis)}>{r.likelihood} × {r.impact}</span>],
    ['d', 'Main driver', '', r => r.drivers[0]?.analysis || '', r => r.drivers.length ? <><Go view={r.drivers[0].analysis}>{TAB_NAME[r.drivers[0].analysis]}</Go><span className="mono-muted"> · {r.drivers[0].evidence}</span>{r.drivers.length > 1 ? <span className="mono-muted"> and {r.drivers.length - 1} more</span> : null}</> : <span className="mono-muted">None</span>],
    ['sys', 'Affected systems', '', r => r.affectedSystemIds.length, r => <Refs ids={r.affectedSystemIds} max={3} />],
    ['c', 'Confidence', 'nw', r => ['Low', 'Medium', 'High'].indexOf(r.confidence), r => <span className={r.confidence === 'Low' ? 'warnc' : ''} data-tip={r.missingMetadata.length ? A.esc('Missing: ' + r.missingMetadata.join(', ')) : undefined}>{r.confidence}</span>],
    ['resp', 'Response', 'nw', r => ['Immediate', 'Next 30 days', 'Next 90 days', 'Planned', 'Monitor'].indexOf(r.response), r => <span className={r.response === 'Immediate' ? 'bad' : ''}>{r.response}</span>],
    ['act', 'Recommended action', '', r => r.recommendedAction, r => r.recommendedAction]];
  return (
    <Page n={SHEET_NO.risk} title="Risk priority" wide lede={<>{R.model.name} ({R.model.version}). {R.model.interpretation} The answers on Sheet 14 stand on these scores and never recalculate them.</>}>
      <Tiles list={[['Assessed', S.assessedRecords, false, 'records, owners aside'], ['Critical', S.critical, S.critical > 0, 'score 75 to 100'], ['High', S.high, S.high > 0, 'score 50 to 74'], ['Moderate', S.moderate, false, 'score 25 to 49'], ['Low', S.low, false, 'score 0 to 24'], ['Low confidence', S.lowConfidence, S.lowConfidence > 0, 'missing metadata']]} />
      <div className="fig"><Tab n="13.1" title="How the score is worked out" cap={R.model.formula} />
        <p className="mono-muted">Likelihood weights: expired 5, within 7 days 4.5, within 30 days 4, within 60 days 2.5; weak crypto 3 plus 0.5 a reason; file storage 4, unknown storage 3; overdue rotation 2 to 3; reuse 1.5 plus 0.5 a system; post-quantum 1 plus the HNDL priority over 20, up to 3; CA concentration 0.5 plus 0.25 a certificate, up to 2; no owner 0.5. Impact: sensitivity Low 1, Medium 2, High 4, Critical 5, from the record or the most sensitive system that depends on it, plus 1 for two or more dependent records.</p></div>
      <div className="fig"><Tab n="13.2" title="Every record, highest score first" cap="Response windows: Critical immediately, High within 30 days, Moderate within 90 days." />
        {print ? null : <div className="acts"><Btn cls="sm" onClick={() => exportDialog('risk')}>Export as CSV</Btn></div>}
        <div className="ndwrap"><SortTable k="risk" cols={cols} rows={R.records} rowAttrs={r => ({ id: r.id })} def={{ k: 'score', d: -1 }} /></div></div>
    </Page>);
}
