// The Crypto Atlas engine. The register logic is the original's (model.ts, risk.ts):
// this file wraps it in the shape the shared shell and kit expect (A.DB, A.BASE, A.st,
// normalise, diffLines, isDirty, bust, kindOf), adds the register's settings block, and
// works out the figures the sheets draw. Every edit goes through the original's own
// functions, so the metadata-only guard and the ID rules hold exactly as they did.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { addItem, addRelation, analyses, assertSafe, blastRadius, cbom, commonFields, configs, daysUntil, defaultRules, entityTypes, expiryBucket, findings, owned,
  parseRegister, relationConstraints, removeItem, systemsUsing, weakReasons, type AnalysisId, type EntityType, type Fields, type Finding, type Item, type RelationType } from './model';
import { assessRisk, type RecordRisk } from './risk';

type Any = any;
import { toCSV } from '../kit/register';
export type CryptoAtlas = Record<string, Any>;

export const DEFAULT_META = { title: 'Crypto Atlas', org: '', preparedBy: '', updated: '', revision: 1, note: '' };
export const KIND_NAME: Record<string, [string, string]> = Object.fromEntries(
  (entityTypes as readonly string[]).map(t => [t, [configs[t as EntityType].singular, configs[t as EntityType].label.toLowerCase()]] as [string, [string, string]]).concat([['relationship', ['Relationship', 'relationships']]]));
/** the form fields of each kind: the original's own, then the two every record carries */
export const FIELDS: Record<string, Any[]> = Object.fromEntries((entityTypes as readonly string[]).map(t => [t, [...configs[t as EntityType].fields, ...commonFields]] as [string, Any[]]).concat([['relationship', []]]));
export const RELATION_TYPES = Object.keys(relationConstraints) as RelationType[];
/** what each relationship says, read source to target */
export const RELATION_SAYS: Record<RelationType, string> = { issues: 'issues', backs: 'backs', uses: 'uses', holds: 'holds', owns: 'owns' };
export const STATUS_FILTERS: [string, string][] = [['', 'All statuses'], ['risk', 'At risk'], ['healthy', 'No findings'], ['ownerless', 'Ownerless']];
const MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

export function createCryptoAtlas(register: unknown, today?: string): CryptoAtlas {
  const A: CryptoAtlas = {};
  const NOW = today ? new Date(today + 'T12:00:00Z') : new Date();
  const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
  const uniq = <T,>(l: T[]): T[] => Array.from(new Set(l));
  const plural = (n: number, w: string, p?: string) => n + ' ' + (n === 1 ? w : (p || w + 's'));
  const esc = (s: Any) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isoToday = () => NOW.getUTCFullYear() + '-' + pad(NOW.getUTCMonth() + 1) + '-' + pad(NOW.getUTCDate());
  const parseD = (s: Any) => { if (!s) return null; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fmtDate = (d: Date | null) => d ? MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : 'Not recorded';
  const fmtD = (s: Any) => fmtDate(parseD(s));
  const num = (v: Any) => { if (v === '' || v == null) return null; const n = Number(v); return isFinite(n) ? n : null; };
  const trunc = (s: Any, n: number) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s; };
  Object.assign(A, { clone, uniq, plural, esc, parseD, fmtDate, fmtD, num, isoToday, trunc, NOW, TODAY: NOW, KIND_NAME, FIELDS, configs, commonFields, entityTypes, analyses,
    relationConstraints, RELATION_TYPES, STATUS_FILTERS, APP_NAME: 'Crypto Atlas', daysUntil: (d: string) => daysUntil(d, NOW) });

  A.st = { view: 'map', sel: null, q: '', etype: '', status: '', flag: false, plate: 'paper', draft: null, msg: null, sort: {}, wtab: 'attention',
    gz: null, gpos: {}, glabels: false, ghide: {}, ask: { turns: [], busy: false, err: '', seq: 0 }, prefill: null };

  /* register */
  A.normalise = (o: Any) => {
    o = o && typeof o === 'object' ? o : {};
    o.meta = Object.assign(clone(DEFAULT_META), o.meta && typeof o.meta === 'object' ? o.meta : {});
    o.version = 1;
    if (!Array.isArray(o.items)) o.items = [];
    if (!Array.isArray(o.relationships)) o.relationships = [];
    if (!o.options || typeof o.options !== 'object' || Array.isArray(o.options)) o.options = {};
    if (!o.counters || typeof o.counters !== 'object' || Array.isArray(o.counters)) o.counters = {};
    const r = o.rules && typeof o.rules === 'object' ? o.rules : {};
    o.rules = { rsaMinimum: typeof r.rsaMinimum === 'number' ? r.rsaMinimum : defaultRules.rsaMinimum, deprecated: Array.isArray(r.deprecated) ? r.deprecated : [...defaultRules.deprecated], quantum: Array.isArray(r.quantum) ? r.quantum : [...defaultRules.quantum] };
    o.example = o.example === true;
    if (typeof o.updatedAt !== 'string') o.updatedAt = '';
    if (!Array.isArray(o.acceptances)) o.acceptances = [];
    o.items.forEach((i: Any) => {
      if (!i.fields || typeof i.fields !== 'object') i.fields = {};
      Object.keys(i.fields).forEach(k => { if (i.fields[k] == null) delete i.fields[k]; else i.fields[k] = String(i.fields[k]); });
      if (typeof i.externalRefs !== 'string') i.externalRefs = i.externalRefs == null ? '' : String(i.externalRefs);
    });
    return o;
  };
  A.DB = A.normalise(clone(register));
  A.BASE = A.normalise(clone(register));
  // the time an edit was made is not a change in itself
  const sig = (o: Any) => JSON.stringify(Object.assign({}, o, { history: [], updatedAt: '' }));
  A.isDirty = () => sig(A.BASE) !== sig(A.DB);

  let C: Any = null; // caches, cleared by bust()
  A.bust = () => { C = null; };
  const cache = () => {
    if (C) return C;
    const ix: Record<string, Item> = {}, rel: Record<string, Any> = {};
    A.DB.items.forEach((i: Item) => { ix[i.id] = i; });
    A.DB.relationships.forEach((r: Any) => { rel[r.id] = r; });
    const F = Object.fromEntries(analyses.map(a => [a.id, findings(A.DB, a.id, NOW)])) as Record<AnalysisId, Finding[]>;
    C = { ix, rel, F, risk: null, riskById: null };
    return C;
  };
  A.kindOf = (id: string) => { const c = cache(); return c.ix[id] ? c.ix[id].type : c.rel[id] ? 'relationship' : null; };
  A.obj = (id: string) => cache().ix[id] || cache().rel[id] || null;
  A.anyObj = A.obj;
  A.item = (id: string): Item | null => cache().ix[id] || null;
  A.label = (id: string) => { const o = A.item(id); return o ? o.name : id; };
  A.nameOf = A.label;
  A.items = (type?: string): Item[] => type ? A.DB.items.filter((i: Item) => i.type === type) : A.DB.items;

  /* the analyses and the risk model, from the original */
  const Fx = (a: AnalysisId): Finding[] => cache().F[a];
  A.F = Fx;
  A.risk = () => { const c = cache(); if (!c.risk) { c.risk = assessRisk(A.DB, NOW); c.riskById = Object.fromEntries(c.risk.records.map((r: RecordRisk) => [r.id, r])); } return c.risk; };
  A.riskOf = (id: string): RecordRisk | null => { A.risk(); return cache().riskById[id] || null; };
  A.findingsOf = (id: string) => analyses.flatMap(a => Fx(a.id).filter(f => f.item.id === id).map(f => ({ analysis: a.id, name: a.name, severity: a.severity, reason: f.reason, score: f.score })));
  A.owners = (id: string) => owned(A.DB, id);
  A.systemsUsing = (id: string) => systemsUsing(A.DB, id);
  A.blastRadius = (id: string) => blastRadius(A.DB, id);
  A.weakReasons = (i: Item) => weakReasons(i, A.DB.rules);
  A.expiryBucket = (i: Item) => expiryBucket(i, NOW);
  A.relsOf = (id: string) => A.DB.relationships.filter((r: Any) => r.source === id || r.target === id);
  /** the counts on the overview and in the title block */
  A.kpiData = () => {
    const c = cache(); if (c.kpi) return c.kpi;
    const certs = A.items('certificate');
    const expired = certs.filter((i: Item) => expiryBucket(i, NOW) === 'Expired');
    const soon = certs.filter((i: Item) => { const d = daysUntil(i.fields['notAfter'], NOW); return d !== null && d >= 0 && d <= 30; });
    const riskIds = new Set(analyses.filter(a => a.id !== 'ca').flatMap(a => Fx(a.id).map(f => f.item.id)));
    const urgentIds = new Set([...expired, ...soon, ...Fx('weak').map(f => f.item), ...Fx('exposure').map(f => f.item)].map((i: Item) => i.id));
    const ownable = A.DB.items.filter((i: Item) => i.type !== 'owner');
    const ownedN = ownable.filter((i: Item) => owned(A.DB, i.id).length).length;
    return (c.kpi = { certs, expired, soon, riskIds, urgentIds, ownable: ownable.length, owned: ownedN, ownershipPct: ownable.length ? Math.round(ownedN / ownable.length * 100) : 0 });
  };
  /** the original's status chip for a record: [text, tone] */
  A.statusOf = (item: Item): [string, string] => {
    if (item.type === 'certificate') { const s = expiryBucket(item, NOW); return [s, s === 'Expired' ? 'critical' : s === 'Healthy' ? 'healthy' : s === 'Unknown' ? '' : 'warning']; }
    if (weakReasons(item, A.DB.rules).length) return ['Weak crypto', 'critical'];
    if (Fx('rotation').some(f => f.item.id === item.id)) return ['Rotation due', 'warning'];
    if (Fx('exposure').some(f => f.item.id === item.id)) return ['Exposed', 'critical'];
    if (item.type !== 'owner' && !owned(A.DB, item.id).length) return ['Ownerless', 'warning'];
    return ['Registered', 'healthy'];
  };
  /** the register as the filter bar leaves it */
  A.matches = (i: Item, q: string) => !q || [i.name, i.id, ...Object.values(i.fields)].join(' ').toLowerCase().includes(q.toLowerCase());
  A.visible = (list?: Item[]) => {
    const st = A.st, K = A.kpiData();
    return (list || A.DB.items).filter((i: Item) => (!st.etype || i.type === st.etype) && A.matches(i, st.q || '')
      && (!st.status || (st.status === 'risk' && K.riskIds.has(i.id)) || (st.status === 'healthy' && !K.riskIds.has(i.id)) || (st.status === 'ownerless' && i.type !== 'owner' && !owned(A.DB, i.id).length))
      && (!st.flag || K.urgentIds.has(i.id)));
  };
  A.filtersOn = () => !!(A.st.q || A.st.etype || A.st.status || A.st.flag);

  /* editing, through the original's own functions */
  const take = (r: Any) => { const meta = A.DB.meta, acc = A.DB.acceptances; A.DB = Object.assign(r, { meta, acceptances: acc }); A.bust(); };
  /** add (no id) or replace a record; returns its ID. Throws the original's own messages. */
  A.saveItem = (type: EntityType, name: string, fields: Fields, refs = '', id?: string) => {
    const clean: Fields = {};
    Object.keys(fields || {}).forEach(k => { const v = String(fields[k] ?? '').trim(); if (v) clean[k] = v; });
    const next = addItem(A.DB, type, name, clean, String(refs || '').trim(), id || undefined);
    take(next);
    return id || next.items[next.items.length - 1].id;
  };
  A.removeItem = (id: string) => { take(removeItem(A.DB, id)); if (A.st.sel === id) A.st.sel = null; };
  A.addRel = (source: string, target: string, type: RelationType) => take(addRelation(A.DB, source, target, type));
  A.removeRel = (rid: string) => take({ ...A.DB, relationships: A.DB.relationships.filter((r: Any) => r.id !== rid), updatedAt: new Date().toISOString() });
  A.setRules = (rules: Any) => { assertSafe(rules); take({ ...A.DB, rules, updatedAt: new Date().toISOString() }); };
  /** the original's relationship dialog: a source and target by ID, by name, or new by name */
  A.relate = (type: RelationType, sourceText: string, targetText: string, targetType: EntityType) => {
    assertSafe({ sourceText, targetText });
    let reg: Any = A.DB;
    const find = (text: string) => reg.items.find((i: Item) => i.id === text || i.name === text || `${i.id} · ${i.name}` === text);
    let source = find(sourceText.trim()), target = find(targetText.trim());
    if (!source) { if (!sourceText.trim()) throw new Error('Source and target are required.'); reg = addItem(reg, relationConstraints[type].source[0], sourceText.trim(), {}); source = reg.items.at(-1); }
    if (!target) { if (!targetText.trim()) throw new Error('Source and target are required.'); reg = addItem(reg, targetType, targetText.trim(), {}); target = reg.items.at(-1); }
    reg = addRelation(reg, source.id, target.id, type);
    take(reg);
    return source.id;
  };
  /** the value suggestions a field offers: its own options, those used before, and for issuer and consuming system the CAs and systems */
  A.fieldOptions = (f: Any): string[] | undefined => {
    const extra = f.key === 'issuer' ? A.items('ca').map((i: Item) => i.name) : f.key === 'consumingSystem' ? A.items('system').map((i: Item) => i.name) : [];
    if (!f.options && !(A.DB.options[f.key] || []).length && !extra.length) return undefined;
    return uniq([...(f.options || []), ...(A.DB.options[f.key] || []), ...extra]);
  };

  /* validation, for the Data sheet: the original's own reader */
  A.validate = (o: Any) => {
    if (!o || typeof o !== 'object') return ['Top level must be an object.'];
    try {
      const copy = Object.assign({}, o); delete copy.meta; delete copy.acceptances; delete copy.history;
      if (copy.version == null) copy.version = 1;
      if (copy.rules == null) copy.rules = clone(defaultRules);
      parseRegister(JSON.stringify(copy));
      if (o.meta != null && (typeof o.meta !== 'object' || Array.isArray(o.meta))) return ['meta must be an object.'];
      return [];
    } catch (e) { return [(e as Error).message]; }
  };

  /* change list, for the save bar and revisions */
  const short = (v: Any) => { let s = typeof v === 'string' ? v : JSON.stringify(v); if (s === undefined) s = '(none)'; return s.length > 60 ? s.slice(0, 59) + '…' : s; };
  A.diffLines = (a: Any, b: Any) => {
    const out: Any[] = [];
    const X: Record<string, Any> = {}, Y: Record<string, Any> = {};
    (a.items || []).forEach((x: Any) => { X[x.id] = x; }); (b.items || []).forEach((x: Any) => { Y[x.id] = x; });
    const kn = (x: Any) => (KIND_NAME[x.type] || ['Record'])[0];
    Object.keys(Y).forEach(id => {
      const y = Y[id], x = X[id];
      if (!x) { out.push({ t: 'add', text: kn(y) + ' ' + id + ' added: ' + y.name }); return; }
      if (x.name !== y.name) out.push({ t: 'chg', text: id + ' name: ' + short(x.name) + ' → ' + short(y.name) });
      uniq(Object.keys(x.fields || {}).concat(Object.keys(y.fields || {}))).forEach(f => { if ((x.fields || {})[f] !== (y.fields || {})[f]) out.push({ t: 'chg', text: id + ' ' + f + ': ' + short((x.fields || {})[f] ?? '(none)') + ' → ' + short((y.fields || {})[f] ?? '(none)') }); });
      if ((x.externalRefs || '') !== (y.externalRefs || '')) out.push({ t: 'chg', text: id + ' external refs: ' + short(x.externalRefs || '(none)') + ' → ' + short(y.externalRefs || '(none)') });
    });
    Object.keys(X).forEach(id => { if (!Y[id]) out.push({ t: 'del', text: kn(X[id]) + ' ' + id + ' removed: ' + X[id].name }); });
    const rk = (r: Any) => r.source + ' ' + r.type + ' ' + r.target;
    const RA = new Set((a.relationships || []).map(rk)), RB = new Set((b.relationships || []).map(rk));
    (b.relationships || []).forEach((r: Any) => { if (!RA.has(rk(r))) out.push({ t: 'add', text: 'Relationship added: ' + rk(r) }); });
    (a.relationships || []).forEach((r: Any) => { if (!RB.has(rk(r))) out.push({ t: 'del', text: 'Relationship removed: ' + rk(r) }); });
    if (JSON.stringify(a.rules) !== JSON.stringify(b.rules)) out.push({ t: 'chg', text: 'Analysis rules changed' });
    if (JSON.stringify(a.options || {}) !== JSON.stringify(b.options || {})) out.push({ t: 'chg', text: 'Remembered field values changed' });
    if (JSON.stringify(a.counters || {}) !== JSON.stringify(b.counters || {}) && !out.some(x => x.t === 'add')) out.push({ t: 'chg', text: 'ID counters advanced (a deleted ID is not reused)' });
    if (!!a.example !== !!b.example) out.push({ t: 'chg', text: b.example ? 'Example register loaded' : 'Now a personal register' });
    const ma = a.meta || {}, mb = b.meta || {};
    uniq(Object.keys(ma).concat(Object.keys(mb))).forEach(k => { if (k === 'revision' || k === 'updated') return; if (JSON.stringify(ma[k]) !== JSON.stringify(mb[k])) out.push({ t: 'chg', text: 'Settings ' + k + ': ' + short(ma[k]) + ' → ' + short(mb[k]) }); });
    return out;
  };
  A.fileStem = () => (String(A.DB.meta.org || 'crypto').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'crypto') + '-crypto-atlas-rev' + A.DB.meta.revision + (A.isDirty() ? '-draft' : '') + '-' + isoToday();

  /* CSV, as the original: a name column is required; a matching ID updates the record */
  A.toCSV = toCSV;
  A.parseCSV = (text: string) => {
    text = String(text || '').replace(/^\uFEFF/, '');
    const rows: string[][] = []; let row: string[] = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
      if (c === '"') { q = true; continue; } if (c === ',') { row.push(cell); cell = ''; continue; } if (c === '\r') continue;
      if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; continue; } cell += c;
    }
    if (q) throw new Error('CSV error: a quoted field is not closed.');
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim() !== '')).map(r => r.map(x => /^'[=+\-@\t\r]/.test(x) ? x.slice(1) : x));
  };
  A.csvColumns = (type: EntityType) => ['id', 'name', ...configs[type].fields.map(f => f.key), ...commonFields.map(f => f.key), 'externalRefs'];
  A.entityCSV = (type: EntityType) => { const cols = A.csvColumns(type); return A.toCSV([cols].concat(A.items(type).map((i: Item) => cols.map((c: string) => c === 'id' ? i.id : c === 'name' ? i.name : c === 'externalRefs' ? i.externalRefs : i.fields[c] ?? '')))); };
  A.templateCSV = (type: EntityType) => A.toCSV([A.csvColumns(type).filter((c: string) => c !== 'id')]);
  /** import rows of one entity type; all or nothing, as the original */
  A.importCSV = (type: EntityType, text: string) => {
    assertSafe(text);
    const rows = A.parseCSV(text);
    if (!rows.length) throw new Error('The CSV has no records.');
    const head = rows[0].map((h: string) => h.trim());
    if (head.indexOf('name') < 0) throw new Error('The CSV must have a name column.');
    if (rows.length < 2) throw new Error('The CSV has no records.');
    let next: Any = A.DB;
    rows.slice(1).forEach((r: string[], idx: number) => {
      const o: Record<string, string> = {}; head.forEach((h: string, k: number) => { o[h] = r[k] ?? ''; });
      const fields: Fields = {}; Object.keys(o).forEach(k => { if (['id', 'name', 'externalRefs'].indexOf(k) < 0 && o[k] !== '') fields[k] = o[k]; });
      try { const existing = o.id ? next.items.find((i: Item) => i.id === o.id && i.type === type) : undefined; next = addItem(next, type, o.name ?? '', fields, o.externalRefs ?? '', existing?.id); }
      catch (e) { throw new Error(`Row ${idx + 2}: ${e instanceof Error ? e.message : 'Invalid metadata'}`); }
    });
    take(next);
    return rows.length - 1;
  };
  A.riskCSV = () => A.toCSV([['ID', 'Name', 'Entity', 'Score', 'Band', 'Likelihood', 'Impact', 'Impact basis', 'Confidence', 'Missing metadata', 'Drivers', 'Affected systems', 'Response', 'Recommended action']]
    .concat(A.risk().records.map((r: RecordRisk) => [r.id, r.name, configs[r.type].singular, r.score, r.band, r.likelihood, r.impact, r.impactBasis, r.confidence, r.missingMetadata.join('; '),
      r.drivers.map(d => d.analysis + ' (' + d.likelihood + '): ' + d.evidence).join('; '), r.affectedSystemIds.join('; '), r.response, r.recommendedAction])));
  A.findingsCSV = () => A.toCSV([['Analysis', 'ID', 'Name', 'Entity', 'Finding']].concat(analyses.flatMap(a => Fx(a.id).map(f => [a.name, f.item.id, f.item.name, configs[f.item.type].singular, f.reason]))));
  A.cbom = () => cbom(A.DB, NOW);
  /** the register as the web atlas reads it: no settings block */
  A.webRegister = () => { const o = clone(A.DB); delete o.meta; delete o.acceptances; delete o.history; return o; };
  return A;
}
