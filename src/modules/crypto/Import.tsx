// Import, as the original's: CSV for one entity type at a time (a name column is needed,
// and a matching ID updates the record), a template to start from, and a public PEM
// certificate read into a new record. Only metadata comes in; a secret stops the import.
import { useRef, useState } from 'react';
import { Modal } from '../app/Forms';
import { Icon } from './icons';
import { parsePEM } from './x509';
import { useAA } from './ui';

export function ImportDialog({ close }: { close(): void }) {
  const { A, st, changed, flash, saveFile, openText, desktop, openForm, go } = useAA();
  const [tab, setTab] = useState<'csv' | 'pem'>('csv');
  const [type, setType] = useState<string>(st.etype || 'certificate');
  const [csv, setCsv] = useState('');
  const [pem, setPem] = useState('');
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const choose = async () => {
    setErr('');
    if (desktop) { const t = await openText('Choose a CSV of ' + A.configs[type].label.toLowerCase(), '*.csv'); if (t != null) setCsv(t); return; }
    file.current?.click();
  };
  const run = () => {
    try { const n = A.importCSV(type, csv); close(); changed(); go('register'); st.etype = type; flash(A.plural(n, A.configs[type].singular.toLowerCase()) + ' imported. Save a revision to keep them.'); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not import CSV.'); }
  };
  const readPEM = () => {
    try { const r = parsePEM(pem); st.prefill = { type: 'certificate', ...r }; close(); openForm('certificate', null); }
    catch (e) { setErr(e instanceof Error ? e.message : 'This certificate could not be parsed.'); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">IMPORT</span><h3>Import metadata</h3></div>
      <div className="subtabs"><button type="button" aria-pressed={tab === 'csv'} onClick={() => { setTab('csv'); setErr(''); }}>CSV by entity</button><button type="button" id="ipem" aria-pressed={tab === 'pem'} onClick={() => { setTab('pem'); setErr(''); }}>Certificate (PEM)</button></div>
      {tab === 'csv' ? <>
        <div className="subtabs" id="itypes">{A.entityTypes.map((t: string) => <button key={t} type="button" aria-pressed={type === t} onClick={() => { setType(t); setCsv(''); setErr(''); }}><Icon kind={t} /> {A.configs[t].label}</button>)}</div>
        <p className="notice">Only metadata is imported. A name column is required; matching IDs update existing records. New records receive stable prefixed IDs. Columns: {A.csvColumns(type).join(', ')}.</p>
        <div className="acts"><button className="btn" type="button" onClick={choose}>Choose CSV</button>
          <button className="btn" type="button" onClick={() => saveFile(A.configs[type].prefix + '-template.csv', A.templateCSV(type))}>CSV template</button></div>
        <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); e.target.value = ''; }} />
        <label className="fl wide"><span>CSV data</span><textarea id="icsv" rows={10} spellCheck={false} value={csv} onChange={e => setCsv(e.target.value)} /></label>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="button" id="irun" disabled={!csv.trim()} onClick={run}>Import {A.configs[type].label.toLowerCase()}</button></div>
      </> : <>
        <p className="notice">Public certificates only. Private keys are rejected and the PEM itself is not saved: it fills a new certificate record for you to check and save.</p>
        <label className="fl wide"><span>X.509 certificate</span><textarea id="ipemtext" rows={12} spellCheck={false} value={pem} placeholder={'-----BEGIN CERTIFICATE-----\n\n-----END CERTIFICATE-----'} onChange={e => setPem(e.target.value)} /></label>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="button" id="ipemrun" disabled={!pem.trim()} onClick={readPEM}>Parse certificate</button></div>
      </>}
    </Modal>);
}
