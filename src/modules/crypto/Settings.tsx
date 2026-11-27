// Sheet S, the Crypto Atlas's settings: the title block, the original's analysis rules
// (minimum RSA size, deprecated algorithms and protocols, quantum-vulnerable algorithms),
// register information, starting over, and the AI endpoint Sheet 14 asks.
import { useRef, useState } from 'react';
import { Fld, Modal } from '../app/Forms';
import { AISettings } from '../net/Assistant';
import { exampleRegister } from './model';
import { Kv, Tab, useAA } from './ui';

export function SettingsSheet() {
  const { A, st, changed, flash } = useAA();
  const m = A.DB.meta, R = A.DB.rules;
  const form = useRef<HTMLFormElement>(null), rform = useRef<HTMLFormElement>(null);
  const [gen, setGen] = useState(0);
  const [err, setErr] = useState(''), [rerr, setRerr] = useState('');
  const [ask, setAsk] = useState<{ title: string; body: string; ok: string; run(): void } | null>(null);
  const reset = () => { setGen(g => g + 1); setErr(''); setRerr(''); };
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const f = new FormData(form.current!);
    Object.assign(A.DB.meta, { title: String(f.get('title') || '').trim() || 'Crypto Atlas', org: String(f.get('org') || '').trim(), preparedBy: String(f.get('preparedBy') || '').trim(), note: String(f.get('note') || '').trim() });
    changed(); reset(); flash('Settings applied. Save a revision to keep them.');
  };
  const applyRules = (e: React.FormEvent) => {
    e.preventDefault();
    const f = new FormData(rform.current!);
    const rsa = Number(f.get('rsaMinimum'));
    try {
      if (!Number.isFinite(rsa) || rsa < 1) throw new Error('Minimum RSA size must be positive.');
      const list = (k: string) => String(f.get(k) || '').split(',').map(x => x.trim()).filter(Boolean);
      A.setRules({ rsaMinimum: rsa, deprecated: list('deprecated'), quantum: list('quantum') });
      changed(); reset(); flash('Analysis rules updated. Save a revision to keep them.');
    } catch (x) { setRerr(x instanceof Error ? x.message : 'Invalid rules.'); }
  };
  return (
    <div className="page">
      <div className="sheethd"><div className="sn">SHEET S</div><h1>Settings</h1><p>Register-wide settings. Apply writes them as unsaved changes, so they show on Sheet 15 and are kept when you save a revision.</p></div>
      <form id="setf" noValidate ref={form} onSubmit={apply} key={'m' + gen}>
        <div className="fig"><Tab n="S.1" title="Identification" cap="Printed in the title block and on every report." /><div className="fg sfg">
          <Fld label="Register title"><input name="title" type="text" defaultValue={m.title} /></Fld><Fld label="Organisation or client"><input name="org" type="text" defaultValue={m.org} /></Fld>
          <Fld label="Prepared by"><input name="preparedBy" type="text" defaultValue={m.preparedBy} /></Fld><Fld label="Note" wide={4}><input name="note" type="text" defaultValue={m.note} /></Fld></div>
          <div className="ferr">{err}</div><div className="acts"><button className="btn pri" type="submit">Apply settings</button></div></div>
      </form>
      <form id="rulef" noValidate ref={rform} onSubmit={applyRules} key={'r' + gen}>
        <div className="fig"><Tab n="S.2" title="Analysis rules" cap="The policy the weak crypto, post-quantum and risk analyses test against. A deprecated term matches the signature, algorithm, TLS versions and cipher suites of a record; a quantum-vulnerable algorithm matches its algorithm, with ML-DSA, ML-KEM and SLH-DSA never counted." /><div className="fg sfg">
          <Fld label="Minimum RSA size (bits)"><input name="rsaMinimum" id="rsamin" type="number" min={1} defaultValue={R.rsaMinimum} /></Fld>
          <Fld label="Deprecated algorithms and protocols" wide={4} hint="comma-separated"><textarea name="deprecated" id="rdep" rows={2} defaultValue={R.deprecated.join(', ')} /></Fld>
          <Fld label="Quantum-vulnerable asymmetric algorithms" wide={4} hint="comma-separated"><textarea name="quantum" id="rq" rows={2} defaultValue={R.quantum.join(', ')} /></Fld></div>
          <div className="ferr">{rerr}</div><div className="acts"><button className="btn pri" type="submit" id="rsave">Save rules</button><button className="btn" type="button" onClick={reset}>Reset form</button></div></div>
      </form>
      <div className="fig"><Tab n="S.3" title="Register information" cap="This register stores descriptive metadata only. Never enter a private key, password, access token or credential value." />
        <Kv rows={[['Storage', 'The client register, with its revisions'], ['Records', A.plural(A.DB.items.length, 'record') + ', ' + A.plural(A.DB.relationships.length, 'relationship')], ['Dataset', A.DB.example ? 'Illustrative example metadata' : 'Personal register']]} />
        <p className="mono-muted">Secret detection is precautionary, not a guarantee; review metadata before saving or sharing.</p></div>
      <div className="fig"><Tab n="S.4" title="Start over" cap="Replace the register contents as unsaved changes. Nothing is lost until you save, and every saved revision stays in the history." />
        <div className="acts"><button className="btn danger" type="button" id="goBlank" onClick={() => setAsk({ title: 'Start an empty register?', body: 'This removes every record and relationship, as unsaved changes. The analysis rules and settings stay.', ok: 'Create empty register', run: () => {
          const o = A.normalise({ meta: A.clone(A.DB.meta), rules: A.clone(A.DB.rules) }); A.DB = o; A.bust(); st.sel = null; changed(); reset(); flash('Empty register created. Save a revision to keep it.'); } })}>Start an empty register</button>
          <button className="btn" type="button" id="goSample" onClick={() => setAsk({ title: 'Load the example register?', body: 'The current contents are replaced by the illustrative example, dated from today, as unsaved changes.', ok: 'Load example', run: () => {
            const o = A.normalise({ ...exampleRegister(A.NOW), meta: A.clone(A.DB.meta) }); A.DB = o; A.bust(); st.sel = null; changed(); reset(); flash('Example register loaded as unsaved changes.'); } })}>Load the example register</button></div></div>
      <AISettings n="S.5" cap="Off by default. These settings belong to this copy of the app, not to the client register. While the assistant is off, nothing is sent anywhere. When it is on, only the questions you ask on Sheet 14 go, with a metadata-only snapshot of the register, and only to the endpoint named here. The key is kept in the Keychain (Credential Manager on Windows)." />
      {ask ? <Modal sm><div className="mhd"><h3>{ask.title}</h3></div><p>{ask.body}</p><div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={() => setAsk(null)}>Cancel</button><button className="btn pri" type="button" id="cbOk" onClick={() => { const r = ask.run; setAsk(null); r(); }}>{ask.ok}</button></div></Modal> : null}
    </div>);
}
