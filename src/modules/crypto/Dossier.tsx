// The Crypto Atlas's file panel: the original's record view. With nothing picked, what
// needs attention first; otherwise the record: its metadata, relationships (removable),
// what the analyses find, its risk score, and for an authority its blast radius.
import type { ReactNode } from 'react';
import { Icon } from './icons';
import { Band, Btn, Kv, Lnk, Owners, Status, Tone, useAA, type Any } from './ui';

const Sec = ({ n, title, children }: { n: string; title: string; children: ReactNode }) => <section><h4><i>{n}</i>{title}</h4>{children}</section>;
const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;

export function Dossier() {
  const { A, st } = useAA();
  const i = st.sel ? A.item(st.sel) : null;
  return <div className="dz">{i ? <RecordFile i={i} /> : <Overview />}</div>;
}

function Overview() {
  const { A, select, go } = useAA();
  const R = A.risk(), top = R.records.filter((r: Any) => r.score > 0).slice(0, 8), K = A.kpiData();
  return <>
    <div className="hd"><div className="kind"><span>FILE</span></div><h3>Nothing picked</h3></div>
    <p className="mono-muted">Pick a record on any sheet to open its file, or add one with + Add. Hover in Fig. 1.1 to see what a record is; pick it to light up its relationships.</p>
    <Sec n="§" title="Fix first">{top.length ? <div>{top.map((r: Any) => <div key={r.id} className="fx"><div><Band b={r.band} /> <b>{r.score}</b> <Lnk id={r.id} text={r.name} /></div><div className="mono-muted">{r.drivers[0]?.evidence}</div></div>)}</div> : <p className="mono-muted">Nothing scores above zero.</p>}
      <p><a className="lnk" onClick={() => go('risk')}>Every record, scored</a></p></Sec>
    <Sec n="§" title="Needs attention now">{K.urgentIds.size ? <p>{K.expired.length} expired, {K.soon.length} expiring within 30 days, {A.F('weak').length} with weak or deprecated crypto, {A.F('exposure').length} keys in file or unknown storage. <a className="lnk" onClick={() => { A.st.wtab = 'attention'; go('overview'); }}>The watchlist</a></p> : <p className="mono-muted">Nothing urgent.</p>}</Sec>
    <Sec n="§" title="Metadata only"><p className="mono-muted">No private keys. No secret values. Anything that looks like a key, token, password or connection string is rejected before it is stored. Secret detection is precautionary, not a guarantee: review metadata before saving or sharing.</p>
      {A.DB.example ? <p className="warnc">This is the illustrative example register. Start a register of your own from Sheet S.</p> : null}
      <p className="mono-muted">{A.plural(A.DB.items.length, 'record')} · {A.plural(A.DB.relationships.length, 'relationship')}. <a className="lnk" onClick={() => select(null)}>Clear</a></p></Sec>
  </>;
}

function RecordFile({ i }: { i: Any }) {
  const { A, openForm, select, changed, go, print, spine, openSpine } = useAA();
  const cfg = A.configs[i.type], sp = spine(i.id), F = A.findingsOf(i.id), r = A.riskOf(i.id);
  const rels = A.relsOf(i.id), blast = i.type === 'ca' ? A.blastRadius(i.id) : [], users = A.systemsUsing(i.id);
  const remove = (rid: string) => { A.removeRel(rid); changed(); };
  const val = (f: Any) => { const v = i.fields[f.key]; if (!v) return muted('Not recorded'); return f.input === 'date' ? A.fmtD(v) + ' (' + v + ')' : v; };
  return <>
    <div className="hd"><div className="kind"><span><Icon kind={i.type} size={14} /> {cfg.singular.toUpperCase()} · {i.id}</span><span>
      {print ? null : <>{sp ? <Btn cls="sm" tip="Open the record this maps to in the spine" onClick={() => openSpine(sp)}>Spine</Btn> : null}{' '}<Btn cls="sm" onClick={() => openForm(i.type, i.id)}>Edit</Btn></>}</span></div>
      <h3>{i.name}</h3><div className="pills"><Status item={i} />{r ? <><Band b={r.band} /><span className="pill">score {r.score}</span></> : null}<span className="pill">Owner: <Owners id={i.id} /></span></div></div>
    <Sec n="1" title="Metadata"><Kv rows={[...cfg.fields, ...A.commonFields].map((f: Any) => [f.label, val(f)] as [string, ReactNode]).concat([['External refs', i.externalRefs || muted('None')]])} /></Sec>
    <Sec n="2" title="Relationships">
      {rels.length ? <div className="lst">{rels.map((x: Any) => { const out = x.source === i.id, other = out ? x.target : x.source;
        return <div key={x.id} className="li rel"><span className="tone">{out ? x.type : 'is ' + ({ issues: 'issued by', backs: 'backed by', uses: 'used by', holds: 'held by', owns: 'owned by' } as Record<string, string>)[x.type]}</span>
          <Lnk id={other} text={other + ' · ' + A.label(other)} />{print ? null : <button className="btn sm xbtn" type="button" aria-label={'Remove relationship ' + x.id} data-tip="Remove this relationship" onClick={() => remove(x.id)}>×</button>}</div>; })}</div>
        : <p className="mono-muted">No relationships recorded.</p>}
      {print ? null : <Btn cls="sm" onClick={() => openForm('relationship', null, i.id)}>+ Relationship</Btn>}</Sec>
    {F.length ? <Sec n="!" title="What the analyses find"><div style={{ display: 'grid', gap: 6 }}>{F.map((f: Any) => <div key={f.analysis} className="fnd"><Tone text={f.name} tone={f.severity} /><div className="mono-muted">{f.reason}</div>
      {print ? null : <a className="lnk" onClick={() => go(f.analysis)}>Open the analysis</a>}</div>)}</div></Sec> : null}
    {r ? <Sec n="3" title="Risk">
      <Kv rows={[['Score', <><b>{r.score}</b> of 100, <Band b={r.band} /></>], ['Likelihood', r.likelihood + ' of 5'], ['Impact', r.impact + ' of 5: ' + r.impactBasis],
        ['Confidence', <span className={r.confidence === 'Low' ? 'warnc' : ''}>{r.confidence}{r.missingMetadata.length ? ', missing ' + r.missingMetadata.join(', ') : ''}</span>],
        ['Drivers', r.drivers.length ? <>{r.drivers.map((d: Any) => <div key={d.analysis}>{d.likelihood} · {d.evidence}</div>)}</> : muted('None')],
        ['Affected systems', r.affectedSystemIds.length ? <>{r.affectedSystemIds.map((s: string, k: number) => <span key={s}>{k ? ', ' : ''}<Lnk id={s} text={A.label(s)} /></span>)}</> : muted('None')],
        ['Response', <span className={r.response === 'Immediate' ? 'bad' : ''}>{r.response}</span>], ['Action', r.recommendedAction]]} /></Sec> : null}
    {i.type === 'ca' ? <Sec n="4" title="Compromise blast radius"><p className="mono-muted">{A.plural(blast.length, 'directly or transitively dependent record')}</p>
      <div className="chips">{blast.map((b: Any) => <span key={b.id} className="chip" data-sel={b.id} onClick={e => { e.stopPropagation(); select(b.id); }}><Icon kind={b.type} /><span className="nm">{b.id}</span></span>)}</div></Sec> : null}
    {users.length ? <Sec n="5" title="Consuming systems"><div className="chips">{users.map((u: Any) => <span key={u.id} className="chip" data-sel={u.id} onClick={e => { e.stopPropagation(); select(u.id); }}><Icon kind="system" /><span className="nm">{u.name}</span></span>)}</div></Sec> : null}
  </>;
}
