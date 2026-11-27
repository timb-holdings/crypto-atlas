// Export and report, as the original's: the whole register as JSON the web atlas reads,
// a CycloneDX 1.6 CBOM, a printable report of the estate and every finding, and CSV by
// entity; with the risk scores and the findings as CSV besides.
import { useState, type ReactElement } from 'react';
import { fonts, renderOff } from '../app/Report';
import { Fld, Modal } from '../app/Forms';
import { REPORT_CSS } from '../net/report.css';
import { ATLAS_CSS } from './atlas.css.generated';
import { MapSheet } from './Graph';
import { AnalysisSheet, OverviewSheet, RegisterSheet, RiskSheet } from './Sheets';
import { useAA, type Any, type Ctx } from './ui';

export const REPORT_SECTIONS: [string, string, boolean][] = [['summary', 'Summary', true], ['map', 'Fig. 1 Relationship graph', true], ['overview', 'Estate overview', true],
  ['analyses', 'The eight analyses', true], ['risk', 'Risk priority', true], ['register', 'Register', true], ['history', 'Revision history', false]];

function Summary({ opts, draft }: { opts: Any; draft: boolean }) {
  const { A } = useAA();
  const m = A.DB.meta, K = A.kpiData(), R = A.risk().summary;
  return <section className="rcover"><div className="page">
    <div className="rtb"><div className="rt"><div className="lbl">Report · {opts.forOrg || m.org}</div><div className="ttl">{m.title || 'Crypto Atlas'} <i>cryptographic risk report</i></div><div>{A.DB.example ? 'Example register · ' : ''}{A.plural(A.DB.items.length, 'record')} · {A.plural(A.DB.relationships.length, 'relationship')}</div></div>
      <div><div className="lbl">Revision</div><div className="v">{m.revision}{draft ? ' draft' : ''}</div></div><div><div className="lbl">Dated</div><div className="v">{A.fmtD(m.updated || A.isoToday())}</div></div>
      <div><div className="lbl">Prepared by</div><div className="v">{m.preparedBy}</div></div><div><div className="lbl">Marking</div><div className="v">{opts.mark || 'None'}</div></div></div>
    <div className="rsum"><div><h2><b>01</b>The estate</h2><ul className="kf">
      <li>{A.plural(K.expired.length, 'certificate')} expired and {K.soon.length} expiring within 30 days.</li>
      <li>{K.riskIds.size} records at risk; {K.urgentIds.size} need attention now.</li>
      <li>Ownership coverage {K.ownershipPct}%: {A.plural(A.F('ownerless').length, 'record')} without an owner.</li>
      <li>{A.plural(A.F('quantum').length, 'record')} on quantum-vulnerable algorithms.</li></ul></div>
      <div><h2><b>02</b>Risk priority</h2><ul className="kf"><li>{R.critical} critical, {R.high} high, {R.moderate} moderate and {R.low} low of {R.assessedRecords} assessed.</li><li>{R.lowConfidence} assessed with low confidence for missing metadata.</li>
        {A.risk().records.slice(0, 5).filter((r: Any) => r.score > 0).map((r: Any) => <li key={r.id}>{r.id} {r.name}: {r.score}, {r.band}. {r.recommendedAction}</li>)}</ul></div></div>
    <p className="mono-muted">Metadata only: no private keys and no secret values. Scores are a relative remediation priority, not a probability.</p>
  </div></section>;
}

export async function buildReport(ctx: Ctx, opts: Any) {
  const { A, st } = ctx;
  const keep = { q: st.q, etype: st.etype, status: st.status, flag: st.flag, sel: st.sel, sort: st.sort, gpos: st.gpos };
  st.q = ''; st.etype = ''; st.status = ''; st.flag = false; st.sel = null; st.sort = {}; st.gpos = {};
  const body: string[] = [], draft = A.isDirty(), esc = A.esc;
  const off = (el: ReactElement) => renderOff(ctx, el);
  const sec = (el: ReactElement) => body.push('<section class="rsec">' + off(el) + '</section>');
  A.bust();
  try {
    if (opts.sections.indexOf('summary') >= 0) body.push(off(<Summary opts={opts} draft={draft} />));
    if (opts.sections.indexOf('map') >= 0) sec(<MapSheet />);
    if (opts.sections.indexOf('overview') >= 0) sec(<OverviewSheet />);
    if (opts.sections.indexOf('analyses') >= 0) A.analyses.forEach((a: Any) => sec(<AnalysisSheet id={a.id} />));
    if (opts.sections.indexOf('risk') >= 0) sec(<RiskSheet />);
    if (opts.sections.indexOf('register') >= 0) sec(<RegisterSheet />);
    if (opts.sections.indexOf('history') >= 0) {
      const H = (ctx.history || []).slice(0, 25);
      body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX A</div><h1>Revision history</h1></div>' + (H.length ? H.map((r: Any) => '<div class="rev"><div class="revh"><b>Rev. ' + esc(r.rev) + '</b> · ' + esc(A.fmtD(String(r.date).slice(0, 10))) + (r.by ? ' · ' + esc(r.by) : '') + (r.note ? ' · <i>' + esc(r.note) + '</i>' : '') + '</div>' +
        ((r.changes || []).length ? '<ul class="chg">' + r.changes.slice(0, 30).map((c: string) => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '</div>').join('') : '<p class="mono-muted">No revisions recorded.</p>') + '</div></section>');
    }
  } finally { Object.assign(st, keep); A.bust(); }
  const title = esc((opts.forOrg || A.DB.meta.org) + ' · Crypto Atlas · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : '')), mark = esc(opts.mark || '');
  return '<!DOCTYPE html>\n<html lang="en-GB" data-plate="paper">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' + (await fonts()) + '\n<style>' + ATLAS_CSS + REPORT_CSS + '</style>\n</head>\n<body class="report">\n' +
    '<div class="screen-note">Print or save as PDF from your browser (Cmd+P or Ctrl+P). Landscape and background graphics are set for you.</div>' +
    body.map(b => b.replace(/^<section class="(rsec|rcover[^"]*)">/, x => x + '<div class="rfoot"><span>' + title + '</span><span>' + mark + '</span><span>Generated ' + esc(A.fmtD(A.isoToday())) + '</span></div>')).join('\n') + '\n</body>\n</html>\n';
}

export function ExportDialog({ close, vendor }: { close(): void; vendor?: string }) {
  const ctx = useAA();
  const { A, desktop, saveFile, flash } = ctx;
  const [fmt, setFmt] = useState(() => { const v = vendor || (desktop ? 'pdf' : 'html'); return !desktop && v === 'pdf' ? 'html' : v; });
  const [secs, setSecs] = useState<string[]>(REPORT_SECTIONS.filter(s => s[2]).map(s => s[0]));
  const [mark, setMark] = useState('Confidential'), [forOrg, setFor] = useState(A.DB.meta.org || '');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const EXPORTS: [string, [string, string, string?][]][] = [
    ['Report', [['pdf', 'Printable report: PDF', 'desk'], ['html', 'Printable report: print-ready HTML']]],
    ['Register', [['json', 'JSON register (the web atlas opens it)'], ['cbom', 'CycloneDX 1.6 CBOM: JSON, metadata only']]],
    ['Analysis', [['risk', 'Risk priority: CSV'], ['findings', 'Findings of the eight analyses: CSV']]],
    ['CSV by entity', A.entityTypes.map((t: string) => ['csv:' + t, A.configs[t].label + ': CSV'])]];
  const rep = fmt === 'pdf' || fmt === 'html';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stem = A.fileStem();
    let out: { name: string; text: string; pdf?: boolean; html?: boolean };
    try {
      if (fmt === 'json') out = { name: stem + '.json', text: JSON.stringify(A.webRegister(), null, 2) };
      else if (fmt === 'cbom') out = { name: stem + '-cbom.json', text: JSON.stringify(A.cbom(), null, 2) };
      else if (fmt === 'risk') out = { name: stem + '-risk.csv', text: A.riskCSV() };
      else if (fmt === 'findings') out = { name: stem + '-findings.csv', text: A.findingsCSV() };
      else if (fmt.indexOf('csv:') === 0) { const t = fmt.slice(4); out = { name: stem + '-' + A.configs[t].prefix.toLowerCase() + '-register.csv', text: A.entityCSV(t) }; }
      else { if (!secs.length) { setErr('Pick at least one section.'); return; } setBusy(true); out = { name: stem + '-report.' + fmt, text: await buildReport(ctx, { sections: secs, mark: mark.trim(), forOrg: forOrg.trim() }), pdf: fmt === 'pdf', html: fmt !== 'pdf' }; }
    } catch (x) { setBusy(false); setErr('Could not build the export: ' + ((x as Error)?.message || x)); return; }
    try {
      if (out.pdf) flash('Building the PDF…');
      const p = await saveFile(out.name, out.text, { html: out.html, pdf: out.pdf });
      setBusy(false);
      if (!p) { setErr('Export cancelled.'); return; }
      close(); flash(desktop ? (out.pdf ? 'Saved ' + p + '.' : 'Exported to ' + p + (out.html ? '. Opened in your browser: print to save as PDF.' : '.')) : 'Exported ' + p + '.', 'ok');
    } catch (x) { setBusy(false); setErr(out.pdf ? 'PDF failed: ' + x + '. Choose the HTML report instead and print it from your browser.' : 'Export failed: ' + x); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">EXPORT</span><h3>Export and report, rev. {A.DB.meta.revision}</h3></div>
      <form id="exf" onSubmit={submit}>
        <div className="fg">
          <Fld label="Format" wide={2}><select name="fmt" value={fmt} onChange={e => setFmt(e.target.value)}>{EXPORTS.map(g => <optgroup key={g[0]} label={g[0]}>{g[1].filter(o => o[2] !== 'desk' || desktop).map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</optgroup>)}</select></Fld>
          {rep ? <div className="fl wide"><span>Report sections</span><div className="cks">{REPORT_SECTIONS.map(s => <label key={s[0]} className="ck"><input type="checkbox" checked={secs.indexOf(s[0]) >= 0} onChange={e => setSecs(x => e.target.checked ? x.concat(s[0]) : x.filter(y => y !== s[0]))} /> <span>{s[1]}</span></label>)}</div></div> : null}
          {rep ? <><Fld label="Classification marking" wide={2} hint="printed on every page"><input type="text" value={mark} onChange={e => setMark(e.target.value)} /></Fld>
            <Fld label="Prepared for" wide={2}><input type="text" value={forOrg} onChange={e => setFor(e.target.value)} /></Fld></> : null}
        </div>
        {fmt === 'json' ? <p className="mono-muted">The register in the web atlas's own format: records, relationships, remembered values, ID counters and the analysis rules. The settings block stays here.</p> : null}
        {fmt === 'cbom' ? <p className="mono-muted">A CycloneDX 1.6 cryptography bill of materials: every record a component, every relationship a dependency. Metadata only.</p> : null}
        {A.isDirty() ? <p className="bad">You have unsaved changes. The export includes them{rep ? ' and is labelled a draft' : ''}.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Export'}</button></div>
      </form>
    </Modal>);
}
