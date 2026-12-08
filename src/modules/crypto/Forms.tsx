// The Crypto Atlas's add and edit forms, as the original's: a record of any of the eight
// types, each field offering its own values, those used before, and for issuer and
// consuming system the authorities and systems on record; and the relationship form,
// where a new name creates the record it names. Secrets are refused before anything is kept.
import { useEffect, useRef, useState } from 'react';
import { Fld, Modal } from '../app/Forms';
import { parsePEM } from './x509';
import { useAA, type Any } from './ui';
export { AcceptForm } from '../app/Forms';

function Field({ f, val, set, opts }: { f: Any; val: string; set(v: string): void; opts?: string[] }) {
  const id = 'cf-' + f.key;
  return <Fld label={f.label} wide={2}><input id={id} name={f.key} type={f.input === 'date' ? 'date' : f.input === 'number' ? 'number' : 'text'} min={f.input === 'number' ? 0 : undefined}
    value={val} onChange={e => set(e.target.value)} list={opts ? id + '-o' : undefined} autoComplete="off" />
    {opts ? <datalist id={id + '-o'}>{opts.map(o => <option key={o} value={o} />)}</datalist> : null}</Fld>;
}

export function RecordForm({ kind, id, pre, close }: { kind: string; id: string | null; pre?: string; close(): void }) {
  if (kind === 'relationship') return <RelationForm pre={pre} close={close} />;
  return <ItemForm kind={kind} id={id} close={close} />;
}

function ItemForm({ kind, id, close }: { kind: string; id: string | null; close(): void }) {
  const { A, st, changed, select } = useAA();
  const old = id ? A.item(id) : null;
  const [filled] = useState(() => !old && st.prefill && st.prefill.type === kind ? st.prefill : null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- clears the prefill once, when the form opens
  useEffect(() => { if (filled) st.prefill = null; }, []);
  const [name, setName] = useState<string>(old ? old.name : filled ? filled.name : '');
  const [fields, setFields] = useState<Record<string, string>>(() => old ? { ...old.fields } : filled ? { ...filled.fields } : {});
  const [refs, setRefs] = useState<string>(old ? old.externalRefs : '');
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState(false);
  const [pem, setPem] = useState<string | null>(null);
  const cfg = A.configs[kind];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    try { const nid = A.saveItem(kind, name, fields, refs, id || undefined); close(); changed(); select(nid); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Could not save record.'); }
  };
  const remove = () => { if (!armed) { setArmed(true); return; } A.removeItem(id); close(); select(null); changed(); };
  const readPEM = () => { try { const r = parsePEM(pem || ''); setName(r.name); setFields(r.fields); setPem(null); setErr(''); } catch (x) { setErr(x instanceof Error ? x.message : 'This certificate could not be parsed.'); } };
  const nrel = old ? A.relsOf(id).length : 0;
  return (
    <Modal>
      <div className="mhd"><span className="sn">{old ? 'EDIT' : 'ADD'}</span><h3>{old ? cfg.singular + ': ' + old.id : 'New ' + cfg.singular.toLowerCase()}</h3></div>
      <form id="frm" onSubmit={submit} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
        <p className="notice">Metadata only. Private keys and secret values are rejected.</p>
        {pem != null ? <div className="fg"><Fld label="X.509 certificate (PEM)" wide={4} hint="public certificates only; the PEM itself is not kept"><textarea id="cpem" rows={9} spellCheck={false} value={pem} placeholder={'-----BEGIN CERTIFICATE-----\n\n-----END CERTIFICATE-----'} onChange={e => setPem(e.target.value)} /></Fld></div> : null}
        <div className="fg">
          <Fld label="Record name *" wide={4}><input id="cname" name="name" type="text" required value={name} onChange={e => setName(e.target.value)} autoFocus={!old} autoComplete="off" /></Fld>
          {[...cfg.fields, ...A.commonFields].map((f: Any) => <Field key={f.key} f={f} val={fields[f.key] ?? ''} set={v => setFields(p => ({ ...p, [f.key]: v }))} opts={A.fieldOptions(f)} />)}
          <Fld label="External refs" wide={4} hint="IDs in other systems, such as a CMDB or ticket"><input id="crefs" name="externalRefs" type="text" value={refs} onChange={e => setRefs(e.target.value)} /></Fld>
        </div>
        {old && nrel ? <p className="rule-note">{A.plural(nrel, 'relationship')} go with it if it is deleted.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts">{old ? <button className="btn danger" type="button" data-armed={armed ? '1' : undefined} onClick={remove}>{armed ? 'Delete: click again' : 'Delete'}</button> : null}
          {kind === 'certificate' && !old ? (pem == null ? <button className="btn" type="button" id="cpembtn" onClick={() => { setPem(''); setErr(''); }}>Paste PEM</button> : <button className="btn" type="button" id="cpemread" disabled={!pem.trim()} onClick={readPEM}>Read certificate</button>) : null}
          <span className="tabsp" /><button className="btn" type="button" id="fcan" onClick={close}>Cancel</button><button className="btn pri" type="submit">{old ? 'Save changes' : 'Save record'}</button></div>
      </form>
    </Modal>);
}

function RelationForm({ pre, close }: { pre?: string; close(): void }) {
  const { A, changed, select } = useAA();
  const p = pre ? A.item(pre) : null;
  const asSource = p ? (Object.keys(A.relationConstraints) as string[]).find(t => A.relationConstraints[t].source.indexOf(p.type) >= 0) : undefined;
  const [type, setType] = useState<string>(asSource || 'uses');
  const [src, setSrc] = useState<string>(p && asSource ? p.id + ' · ' + p.name : '');
  const [tgt, setTgt] = useState<string>(p && !asSource ? p.id + ' · ' + p.name : '');
  const [ttype, setTtype] = useState<string>(A.relationConstraints[asSource || 'uses'].target[0]);
  const [err, setErr] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const C = A.relationConstraints[type];
  const pick = (t: string) => { setType(t); setTtype(A.relationConstraints[t].target[0]); setErr(''); if (p && A.relationConstraints[t].source.indexOf(p.type) < 0) setSrc(''); if (p && A.relationConstraints[t].target.indexOf(p.type) >= 0 && !asSource) setTgt(p.id + ' · ' + p.name); };
  const opts = (kinds: string[]) => A.DB.items.filter((i: Any) => kinds.indexOf(i.type) >= 0).map((i: Any) => i.id + ' · ' + i.name);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    try { const sid = A.relate(type, src, tgt, ttype); close(); changed(); select(sid); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Could not save relationship.'); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">ADD</span><h3>New relationship</h3></div>
      <form id="frm" ref={form} onSubmit={submit} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
        <div className="subtabs" id="reltypes">{A.RELATION_TYPES.map((t: string) => <button key={t} type="button" aria-pressed={type === t} onClick={() => pick(t)}>{t}</button>)}</div>
        <p className="mono-muted">{C.source.map((s: string) => A.configs[s].singular).join(', ')} {type} {type === 'owns' ? 'any record' : C.target.map((s: string) => A.configs[s].singular.toLowerCase()).join(', ')}.</p>
        <div className="fg">
          <Fld label={'Source (' + C.source.map((s: string) => A.configs[s].singular).join(', ') + ')'} wide={2}><input id="rsrc" type="text" value={src} onChange={e => setSrc(e.target.value)} list="rsrc-o" autoComplete="off" />
            <datalist id="rsrc-o">{opts(C.source).map((o: string) => <option key={o} value={o} />)}</datalist></Fld>
          <Fld label="Target" wide={2}><input id="rtgt" type="text" value={tgt} onChange={e => setTgt(e.target.value)} list="rtgt-o" autoComplete="off" />
            <datalist id="rtgt-o">{opts(C.target).map((o: string) => <option key={o} value={o} />)}</datalist></Fld>
          <div className="fl wide"><span>A new target is a</span><div className="subtabs">{C.target.map((t: string) => <button key={t} type="button" aria-pressed={ttype === t} onClick={() => setTtype(t)}>{A.configs[t].singular}</button>)}</div></div>
        </div>
        <p className="mono-muted">Pick an existing record by ID or name. A name not yet on record creates a metadata record of that type.</p>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="submit">Save relationship</button></div>
      </form>
    </Modal>);
}
