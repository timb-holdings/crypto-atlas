// The Crypto Atlas inside The Atlas Series: the web atlas's register, analyses, risk model
// and questions, one for one, in the atlas family's sheets, with the relationship graph
// up front. Systems and owners are shared with the other atlases through the spine.
import { createCryptoAtlas } from './engine';
import './atlas.generated.css';
import { AskSheet } from './AskSheet';
import { Dossier } from './Dossier';
import { AcceptForm, RecordForm } from './Forms';
import { MapSheet } from './Graph';
import { ImportDialog } from './Import';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { analysisSheets, AnalysesSheet, OverviewSheet, RegisterSheet, RiskSheet } from './Sheets';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { SHEET_NO, TAB_NAME, useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  return <>
    <label>Entity <select id="fetype" value={st.etype || ''} onChange={e => set('etype', e.target.value)}><option value="">All</option>{A.entityTypes.map((t: string) => <option key={t} value={t}>{A.configs[t].label}</option>)}</select></label>
    <label>Status <select id="fstatus" value={st.status || ''} onChange={e => set('status', e.target.value)}>{A.STATUS_FILTERS.map(([k, l]: string[]) => <option key={k} value={k}>{l}</option>)}</select></label>
  </>;
}

export const cryptoAtlas: AtlasConfig = {
  id: 'crypto', dom: 'crypto', create: (reg: unknown) => createCryptoAtlas(reg), plateKey: 'cryptoatlas.plate',
  views: ([['map', 'Graph'], ['overview', 'Overview'], ['register', 'Register'], ['analyses', 'Analyses'], ...Object.keys(TAB_NAME).map(k => [k, TAB_NAME[k]]), ['risk', 'Risk'], ['ask', 'Ask'], ['revisions', 'Revisions']] as [string, string][])
    .map(v => [v[0], SHEET_NO[v[0]], v[1]] as [string, string, string]).concat([['settings', 'S', 'Settings'], ['data', 'A', 'Data']]),
  lbl: 'Client', sub: 'the cryptographic estate',
  kpis: A => {
    const K = A.kpiData(), R = A.risk(), top = R.records[0];
    return [
      ['assets', 'Assets', A.DB.items.length, A.DB.relationships.length + ' links', false, 'Every record in the register, across eight entity types'],
      ['expiry', 'Expiring', K.soon.length, K.expired.length + ' expired', K.soon.length + K.expired.length > 0, 'Certificates expiring within 30 days, and those already expired'],
      ['risk', 'At risk', K.riskIds.size, K.urgentIds.size + ' urgent', K.urgentIds.size > 0, 'Records with a finding in any analysis but CA concentration; urgent is expired, expiring within 30 days, weak crypto or exposed keys'],
      ['own', 'Ownership', K.ownershipPct, '%', K.ownershipPct < 100, A.F('ownerless').length + ' records without an owner'],
      ['weak', 'Weak crypto', A.F('weak').length, 'records', A.F('weak').length > 0, 'Below the analysis rules: short RSA keys and deprecated algorithms or protocols'],
      ['quantum', 'Post-quantum', A.F('quantum').length, 'vulnerable', false, 'Records on quantum-vulnerable asymmetric algorithms, ranked by harvest-now, decrypt-later priority'],
      ['top', 'Top risk', top && top.score ? top.score : '·', top && top.score ? top.band : 'none', !!(top && (top.band === 'Critical' || top.band === 'High')), top && top.score ? top.id + ' ' + top.name + ': ' + top.recommendedAction : 'Nothing scores above zero']];
  },
  kpi: (A, k) => { if (k === 'risk') A.st.status = 'risk'; return ({ assets: 'register', expiry: 'expiry', risk: 'register', own: 'ownerless', weak: 'weak', quantum: 'quantum', top: 'risk' } as Record<string, string>)[k] || 'register'; },
  clearFilters: st => { st.q = ''; st.etype = ''; st.status = ''; st.flag = false; },
  Filters,
  count: A => { const n = A.DB.items.length, v = A.visible().length; return v === n ? A.plural(n, 'record') : v + ' of ' + A.plural(n, 'record') + ' shown'; },
  addKinds: [['certificate', 'Certificate'], ['key', 'Key'], ['secret', 'Secret'], ['ca', 'Certificate authority'], ['store', 'Key store'], ['system', 'System'], ['owner', 'Owner'], ['endpoint', 'Protocol endpoint'], ['relationship', 'Relationship']],
  importLabel: 'Import', findHint: 'ID, name, subject, algorithm, host', flag: ['flag', 'Needs attention only'],
  noFilter: ['analyses', 'risk', 'ask'],
  sheets: { map: MapSheet, overview: OverviewSheet, register: RegisterSheet, analyses: AnalysesSheet, ...analysisSheets, risk: RiskSheet, ask: AskSheet, revisions: RevisionsSheet, settings: SettingsSheet, data: DataSheet },
  Dossier, RecordForm, AcceptForm, ImportDialog, ExportDialog
};

export function CryptoModule(p: ShellProps) { return <Shell cfg={cryptoAtlas} {...p} />; }
