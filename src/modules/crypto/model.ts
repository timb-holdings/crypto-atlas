// The Crypto Atlas register, carried over from the web atlas one for one: eight entity
// types, five relationship types, the metadata-only guard, and the eight analyses.
// Only descriptive metadata is kept: anything that looks like a private key, token,
// password or connection string is rejected before it is stored.
// The one change from the original: every date-dependent function takes "now", so the
// same register always gives the same answer in a test.

export const entityTypes = ['certificate', 'key', 'secret', 'ca', 'store', 'system', 'owner', 'endpoint'] as const;
export type EntityType = typeof entityTypes[number];
export type Fields = Record<string, string>;
export interface Item { id: string; type: EntityType; name: string; fields: Fields; externalRefs: string; }
export type RelationType = 'issues' | 'backs' | 'uses' | 'holds' | 'owns';
export interface Relationship { id: string; source: string; target: string; type: RelationType; }
export interface Rules { rsaMinimum: number; deprecated: string[]; quantum: string[]; }
export interface Register { version: 1; items: Item[]; relationships: Relationship[]; options: Record<string, string[]>; counters: Record<string, number>; rules: Rules; example: boolean; updatedAt: string; }
export interface FieldSpec { key: string; label: string; options?: string[]; input?: 'date' | 'number'; }

export const configs: Record<EntityType, { label: string; singular: string; prefix: string; fields: FieldSpec[] }> = {
  certificate: { label: 'Certificates', singular: 'Certificate', prefix: 'CERT', fields: [
    { key: 'subject', label: 'Subject' }, { key: 'sans', label: 'Subject alternative names' }, { key: 'issuer', label: 'Issuer' }, { key: 'serial', label: 'Serial number' },
    { key: 'notBefore', label: 'Not before', input: 'date' }, { key: 'notAfter', label: 'Not after', input: 'date' },
    { key: 'algorithm', label: 'Key algorithm', options: ['RSA', 'ECDSA', 'Ed25519', 'ML-DSA'] }, { key: 'size', label: 'Key size (bits)', input: 'number' },
    { key: 'signature', label: 'Signature algorithm', options: ['SHA-256', 'SHA-384', 'SHA-1', 'MD5'] }, { key: 'wildcard', label: 'Wildcard', options: ['No', 'Yes'] }, { key: 'environment', label: 'Environment', options: ['Production', 'Staging', 'Development'] }
  ] },
  key: { label: 'Keys', singular: 'Key', prefix: 'KEY', fields: [{ key: 'algorithm', label: 'Algorithm', options: ['RSA', 'ECDSA', 'Ed25519', 'AES', 'ML-KEM'] }, { key: 'size', label: 'Size (bits)', input: 'number' }, { key: 'purpose', label: 'Purpose', options: ['TLS', 'Signing', 'Encryption', 'Authentication'] }, { key: 'storage', label: 'Storage', options: ['HSM', 'Cloud KMS', 'Vault', 'File', 'Unknown'] }, { key: 'rotationDays', label: 'Rotation interval (days)', input: 'number' }, { key: 'lastRotated', label: 'Last rotated', input: 'date' }] },
  secret: { label: 'Secrets', singular: 'Secret', prefix: 'SEC', fields: [{ key: 'secretType', label: 'Type', options: ['API key', 'Token', 'Password', 'Connection string'] }, { key: 'consumingSystem', label: 'Consuming system' }, { key: 'rotationDays', label: 'Rotation interval (days)', input: 'number' }, { key: 'lastRotated', label: 'Last rotated', input: 'date' }] },
  ca: { label: 'Certificate authorities', singular: 'Certificate authority', prefix: 'CA', fields: [{ key: 'visibility', label: 'Visibility', options: ['Public', 'Private'] }, { key: 'level', label: 'Level', options: ['Root', 'Intermediate'] }, { key: 'algorithm', label: 'Algorithm', options: ['RSA', 'ECDSA', 'ML-DSA'] }] },
  store: { label: 'Key stores', singular: 'Key store', prefix: 'STORE', fields: [{ key: 'storage', label: 'Type', options: ['HSM', 'Cloud KMS', 'Vault', 'File', 'Unknown'] }, { key: 'location', label: 'Location' }] },
  system: { label: 'Systems', singular: 'System', prefix: 'SYS', fields: [{ key: 'environment', label: 'Environment', options: ['Production', 'Staging', 'Development'] }, { key: 'description', label: 'Description' }] },
  owner: { label: 'Owners', singular: 'Owner', prefix: 'OWN', fields: [{ key: 'email', label: 'Email' }, { key: 'team', label: 'Team' }] },
  endpoint: { label: 'Protocol endpoints', singular: 'Protocol endpoint', prefix: 'EP', fields: [{ key: 'host', label: 'Host' }, { key: 'port', label: 'Port', input: 'number' }, { key: 'tls', label: 'TLS versions', options: ['TLS 1.3', 'TLS 1.2', 'TLS 1.1', 'TLS 1.0'] }, { key: 'ciphers', label: 'Cipher suites' }] }
};
export const commonFields: FieldSpec[] = [{ key: 'sensitivity', label: 'Data sensitivity', options: ['Low', 'Medium', 'High', 'Critical'] }, { key: 'retentionYears', label: 'Data retention (years)', input: 'number' }];
export const defaultRules: Rules = { rsaMinimum: 2048, deprecated: ['SHA-1', 'MD5', '3DES', 'RC4', 'TLS 1.0', 'TLS 1.1'], quantum: ['RSA', 'ECDSA', 'ECDH', 'Ed25519', 'Ed448', 'DSA', 'DH'] };
export function emptyRegister(): Register { return { version: 1, items: [], relationships: [], options: {}, counters: {}, rules: { ...defaultRules, deprecated: [...defaultRules.deprecated], quantum: [...defaultRules.quantum] }, example: false, updatedAt: new Date().toISOString() }; }

export function looksSensitive(value: string): boolean {
  if (/^(?:REL-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim())) return false;
  if (/-----BEGIN (?:[A-Z0-9 ]*PRIVATE KEY|OPENSSH PRIVATE KEY)-----/i.test(value)) return true;
  if (/\b(?:AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{15,})\b/.test(value)) return true;
  if (/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/.test(value)) return true;
  if (/(?:password|passwd|pwd|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[=:]\s*["']?[^\s"';]{3,}/i.test(value)) return true;
  if (/\w+:\/\/[^\s/:]+:[^\s/@]+@/.test(value)) return true;
  if (value.trim().startsWith('-----BEGIN CERTIFICATE-----') && !/PRIVATE KEY/.test(value)) return false;
  const trimmed = value.trim();
  return trimmed.length >= 32 && /^[A-Za-z0-9+/_=-]+$/.test(trimmed) && /[a-z]/.test(trimmed) && /[A-Z]/.test(trimmed) && /[0-9]/.test(trimmed) && !/^[a-f0-9]+$/i.test(trimmed);
}
export function assertSafe(value: unknown): void {
  if (typeof value === 'string' && looksSensitive(value)) throw new Error('Rejected: this value looks like a private key or secret. Only descriptive metadata is permitted.');
  if (Array.isArray(value)) value.forEach(assertSafe);
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, v]) => { assertSafe(key); assertSafe(v); });
}

export function addItem(register: Register, type: EntityType, name: string, fields: Fields, externalRefs = '', id?: string): Register {
  assertSafe({ name, fields, externalRefs });
  if (!name.trim()) throw new Error('A record name is required.');
  for (const field of [...configs[type].fields, ...commonFields]) {
    const value = fields[field.key];
    if (value && field.input === 'number' && (!Number.isFinite(Number(value)) || Number(value) < 0)) throw new Error(`${field.label} must be a non-negative number.`);
    if (value && field.input === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${field.label} must be a date (YYYY-MM-DD).`);
  }
  if (fields['notBefore'] && fields['notAfter'] && fields['notBefore'] > fields['notAfter']) throw new Error('Not after must be on or after not before.');
  const prefix = configs[type].prefix;
  const next = (register.counters[prefix] ?? 0) + 1;
  const record: Item = { id: id ?? `${prefix}-${String(next).padStart(4, '0')}`, type, name: name.trim(), fields: { ...fields }, externalRefs };
  const options = { ...register.options };
  for (const field of [...configs[type].fields, ...commonFields]) if (fields[field.key]) options[field.key] = Array.from(new Set([...(options[field.key] ?? []), fields[field.key] ?? '']));
  return { ...register, items: id ? register.items.map(i => i.id === id ? record : i) : [...register.items, record], options, counters: id ? register.counters : { ...register.counters, [prefix]: next }, updatedAt: new Date().toISOString() };
}
export function removeItem(register: Register, id: string): Register { return { ...register, items: register.items.filter(i => i.id !== id), relationships: register.relationships.filter(r => r.source !== id && r.target !== id), updatedAt: new Date().toISOString() }; }

export const relationConstraints: Record<RelationType, { source: EntityType[]; target: EntityType[] }> = {
  issues: { source: ['ca'], target: ['certificate'] }, backs: { source: ['key'], target: ['certificate'] }, uses: { source: ['system'], target: ['certificate', 'key', 'secret', 'endpoint'] }, holds: { source: ['store'], target: ['key'] }, owns: { source: ['owner'], target: [...entityTypes] }
};
export function addRelation(register: Register, source: string, target: string, type: RelationType): Register {
  const a = register.items.find(i => i.id === source); const b = register.items.find(i => i.id === target);
  const constraint = relationConstraints[type];
  if (!a || !b || a.id === b.id || !constraint.source.includes(a.type) || !constraint.target.includes(b.type)) throw new Error('Choose valid source and target records for this relationship.');
  if (register.relationships.some(r => r.source === source && r.target === target && r.type === type)) throw new Error('This relationship already exists.');
  return { ...register, relationships: [...register.relationships, { id: `REL-${crypto.randomUUID()}`, source, target, type }], updatedAt: new Date().toISOString() };
}

function isObject(v: unknown): v is Record<string, unknown> { return !!v && typeof v === 'object' && !Array.isArray(v); }
export function parseRegister(text: string): Register {
  if (text.length > 20_000_000) throw new Error('Register files must be smaller than 20 MB.');
  const data: unknown = JSON.parse(text); assertSafe(data);
  if (!isObject(data) || data['version'] !== 1 || !Array.isArray(data['items']) || !Array.isArray(data['relationships']) || !isObject(data['rules'])) throw new Error('Not a supported version 1 register.');
  const ids = new Set<string>();
  const items: Item[] = data['items'].map((v: unknown) => {
    if (!isObject(v) || typeof v['id'] !== 'string' || typeof v['name'] !== 'string' || !v['name'].trim() || !entityTypes.includes(v['type'] as EntityType) || !isObject(v['fields']) || Object.values(v['fields']).some(f => typeof f !== 'string') || typeof v['externalRefs'] !== 'string') throw new Error('Invalid record in register.');
    const type = v['type'] as EntityType;
    if (!new RegExp(`^${configs[type].prefix}-[0-9]+$`).test(v['id']) || ids.has(v['id'])) throw new Error('Record IDs must be unique and entity-prefixed.');
    ids.add(v['id']);
    const item: Item = { id: v['id'], name: v['name'], type, fields: v['fields'] as Fields, externalRefs: v['externalRefs'] };
    addItem(emptyRegister(), type, item.name, item.fields, item.externalRefs);
    return item;
  });
  const relationIds = new Set<string>();
  const relationships: Relationship[] = data['relationships'].map((v: unknown) => {
    if (!isObject(v) || typeof v['id'] !== 'string' || typeof v['source'] !== 'string' || typeof v['target'] !== 'string' || typeof v['type'] !== 'string' || !Object.keys(relationConstraints).includes(v['type'])) throw new Error('Invalid relationship.');
    if (relationIds.has(v['id'])) throw new Error('Relationship IDs must be unique.');
    relationIds.add(v['id']);
    const relation = { id: v['id'], source: v['source'], target: v['target'], type: v['type'] as RelationType };
    addRelation({ ...emptyRegister(), items }, relation.source, relation.target, relation.type);
    return relation;
  });
  const rules = data['rules'];
  if (typeof rules['rsaMinimum'] !== 'number' || !Number.isFinite(rules['rsaMinimum']) || rules['rsaMinimum'] < 0 || !Array.isArray(rules['deprecated']) || !Array.isArray(rules['quantum']) || [...rules['deprecated'], ...rules['quantum']].some(v => typeof v !== 'string')) throw new Error('Invalid analysis rules.');
  const base = emptyRegister();
  for (const item of items) { const p = configs[item.type].prefix; base.counters[p] = Math.max(base.counters[p] ?? 0, Number(item.id.slice(p.length + 1))); }
  if (isObject(data['counters'])) for (const [key, value] of Object.entries(data['counters'])) if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) base.counters[key] = Math.max(base.counters[key] ?? 0, value);
  if (isObject(data['options'])) for (const [key, value] of Object.entries(data['options'])) if (Array.isArray(value) && value.every(v => typeof v === 'string')) base.options[key] = value;
  return { ...base, items, relationships, rules: { rsaMinimum: rules['rsaMinimum'], deprecated: rules['deprecated'] as string[], quantum: rules['quantum'] as string[] }, example: data['example'] === true };
}

const day = 86400000;
export function daysUntil(date: string | undefined, now = new Date()): number | null { if (!date || !Number.isFinite(Date.parse(date))) return null; return Math.ceil((Date.parse(date) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / day); }
export function expiryBucket(item: Item, now = new Date()): string { const d = daysUntil(item.fields['notAfter'], now); return d === null ? 'Unknown' : d < 0 ? 'Expired' : d <= 30 ? '≤ 30 days' : d <= 60 ? '31–60 days' : d <= 90 ? '61–90 days' : 'Healthy'; }
export function weakReasons(item: Item, rules: Rules): string[] {
  const f = item.fields; const reasons: string[] = [];
  if (/\bRSA\b/i.test(f['algorithm'] ?? '') && Number(f['size']) > 0 && Number(f['size']) < rules.rsaMinimum) reasons.push(`RSA ${f['size']} < ${rules.rsaMinimum} bits`);
  const cryptoFields = [f['signature'], f['algorithm'], f['tls'], f['ciphers']].filter(Boolean).join(' ').toUpperCase().replace(/SHA[-_ ]?(\d+)/g, 'SHA-$1');
  for (const term of rules.deprecated) if (cryptoFields.includes(term.toUpperCase())) reasons.push(term);
  return reasons;
}
export function owned(register: Register, id: string): Item[] { return register.relationships.filter(r => r.type === 'owns' && r.target === id).map(r => register.items.find(i => i.id === r.source)).filter((i): i is Item => !!i); }
export function systemsUsing(register: Register, id: string): Item[] {
  const targets = new Set([id, ...register.relationships.filter(r => r.type === 'backs' && r.source === id).map(r => r.target)]);
  return register.items.filter(i => i.type === 'system' && register.relationships.some(r => r.type === 'uses' && r.source === i.id && targets.has(r.target)));
}
export function blastRadius(register: Register, caId: string): Item[] {
  const visited = new Set([caId]); let changed = true;
  while (changed) {
    changed = false;
    for (const r of register.relationships) {
      if ((r.type === 'issues' || r.type === 'backs') && visited.has(r.source) && !visited.has(r.target)) { visited.add(r.target); changed = true; }
      if ((r.type === 'uses' || r.type === 'backs') && visited.has(r.target) && !visited.has(r.source)) { visited.add(r.source); changed = true; }
    }
  }
  return register.items.filter(i => visited.has(i.id) && i.id !== caId);
}
export function pqScore(register: Register, item: Item): number {
  const systems = systemsUsing(register, item.id);
  const protectedItems = [item, ...systems];
  const levels: Record<string, number> = { Low: 1, Medium: 2, High: 3, Critical: 4 };
  return Math.max(...protectedItems.map(i => (levels[i.fields['sensitivity'] ?? 'Medium'] ?? 2) * Math.max(1, Number(i.fields['retentionYears']) || 1)));
}

export const analyses = [
  { id: 'expiry', name: 'Expiry runway', detail: 'Certificates expiring within 90 days', severity: 'critical' },
  { id: 'weak', name: 'Weak & deprecated crypto', detail: 'Algorithms below the current policy', severity: 'critical' },
  { id: 'ownerless', name: 'Ownerless items', detail: 'Records without an assigned owner', severity: 'warning' },
  { id: 'rotation', name: 'Rotation overdue', detail: 'Keys and secrets past their rotation date', severity: 'warning' },
  { id: 'reuse', name: 'Key reuse & wildcard sprawl', detail: 'Credentials shared across systems', severity: 'warning' },
  { id: 'exposure', name: 'Private key exposure', detail: 'Keys with file or unknown storage', severity: 'critical' },
  { id: 'ca', name: 'CA concentration', detail: 'Issuing authority dependencies and blast radius', severity: 'warning' },
  { id: 'quantum', name: 'Post-quantum readiness', detail: 'Quantum-vulnerable asymmetric algorithms', severity: 'warning' }
] as const;
export type AnalysisId = typeof analyses[number]['id'];
export interface Finding { item: Item; reason: string; score?: number; }
export function findings(register: Register, analysis: AnalysisId, now = new Date()): Finding[] {
  const result: Finding[] = [];
  for (const item of register.items) {
    const f = item.fields; let reason = ''; let score = 0;
    if (analysis === 'expiry' && item.type === 'certificate') { const days = daysUntil(f['notAfter'], now); if (days !== null && days <= 90) reason = days < 0 ? `Expired ${-days} days ago` : `Expires in ${days} days`; }
    if (analysis === 'weak') reason = weakReasons(item, register.rules).join(' · ');
    if (analysis === 'ownerless' && item.type !== 'owner' && !owned(register, item.id).length) reason = 'No owner assigned';
    if (analysis === 'rotation' && (item.type === 'key' || item.type === 'secret')) {
      const interval = Number(f['rotationDays']); const since = daysUntil(f['lastRotated'], now);
      if (!interval || since === null) reason = 'Rotation schedule unknown';
      else if (-since > interval) reason = `${-since - interval} days overdue · ${interval}-day interval`;
    }
    if (analysis === 'reuse') { const systems = systemsUsing(register, item.id); if ((item.type === 'key' || (item.type === 'certificate' && f['wildcard']?.toLowerCase() === 'yes')) && systems.length > 1) reason = `${systems.length} systems · ${item.type === 'key' ? 'shared key' : 'wildcard certificate'}`; }
    if (analysis === 'exposure' && item.type === 'key' && ['file', 'unknown', ''].includes((f['storage'] ?? '').toLowerCase())) reason = `${f['storage'] || 'Unknown'} storage · potential exposure`;
    if (analysis === 'ca' && item.type === 'ca') { const certs = register.relationships.filter(r => r.source === item.id && r.type === 'issues'); reason = `${certs.length} certificates · ${blastRadius(register, item.id).length} dependent records`; score = certs.length; }
    if (analysis === 'quantum') {
      const classicalAlgorithm = (f['algorithm'] ?? '').replace(/\b(?:ML|SLH)-(?:DSA|KEM)\b/gi, '');
      if (register.rules.quantum.some(a => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(classicalAlgorithm))) { score = pqScore(register, item); reason = `${f['algorithm']} · HNDL priority ${score} · ${f['sensitivity'] || 'Medium'} sensitivity · ${f['retentionYears'] || '1'} yr retention`; }
    }
    if (reason) result.push({ item, reason, score });
  }
  if (analysis === 'quantum' || analysis === 'ca') result.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  if (analysis === 'expiry') result.sort((a, b) => (daysUntil(a.item.fields['notAfter'], now) ?? 0) - (daysUntil(b.item.fields['notAfter'], now) ?? 0));
  return result;
}

export function cbom(register: Register, now = new Date()) {
  const asset = (t: EntityType) => ['certificate', 'key', 'secret', 'ca', 'endpoint'].includes(t);
  return {
    bomFormat: 'CycloneDX', specVersion: '1.6', version: 1, metadata: { timestamp: now.toISOString(), tools: { components: [{ type: 'application', name: 'Crypto Atlas' }] } },
    components: register.items.map(item => ({
      type: asset(item.type) ? 'cryptographic-asset' : item.type === 'system' ? 'application' : 'data', 'bom-ref': item.id, name: item.name,
      properties: [{ name: 'atlas:entityType', value: item.type }, { name: 'atlas:externalRefs', value: item.externalRefs }, ...Object.entries(item.fields).map(([key, value]) => ({ name: `atlas:${key}`, value }))],
      ...(asset(item.type) ? { cryptoProperties: {
        assetType: item.type === 'certificate' ? 'certificate' : item.type === 'endpoint' ? 'protocol' : item.type === 'key' || item.type === 'secret' ? 'related-crypto-material' : 'algorithm',
        ...(item.type === 'key' || item.type === 'secret' ? { relatedCryptoMaterialProperties: { type: item.type === 'key' ? 'private-key' : 'secret-key' } } : {}),
        ...(item.type === 'endpoint' ? { protocolProperties: { type: 'tls' } } : {}),
        ...(item.type === 'certificate' ? { certificateProperties: { subjectName: item.fields['subject'] || item.name, issuerName: item.fields['issuer'] || '', ...(item.fields['notBefore'] ? { notValidBefore: `${item.fields['notBefore']}T00:00:00Z` } : {}), ...(item.fields['notAfter'] ? { notValidAfter: `${item.fields['notAfter']}T00:00:00Z` } : {}) } } : {})
      } } : {})
    })),
    dependencies: register.items.map(item => ({ ref: item.id, dependsOn: Array.from(new Set(register.relationships.filter(r => (r.type === 'uses' && r.source === item.id) || (['issues', 'backs', 'holds', 'owns'].includes(r.type) && r.target === item.id)).map(r => r.type === 'uses' ? r.target : r.source))) }))
  };
}

/** the illustrative register the original opens with, dated from "now" */
export function exampleRegister(now = new Date()): Register {
  let r = emptyRegister();
  const date = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + offset * day).toISOString().slice(0, 10);
  const add = (type: EntityType, name: string, fields: Fields) => { r = addItem(r, type, name, fields); return r.items.at(-1)?.id ?? ''; };
  const owner1 = add('owner', 'Platform engineering', { email: 'platform@example.org', team: 'Infrastructure' });
  const owner2 = add('owner', 'Security operations', { email: 'security@example.org', team: 'Security' });
  const ca1 = add('ca', 'DigiCert Global G2', { visibility: 'Public', level: 'Intermediate', algorithm: 'RSA' });
  const ca2 = add('ca', 'Internal Root CA', { visibility: 'Private', level: 'Root', algorithm: 'RSA' });
  const ca3 = add('ca', 'Let’s Encrypt E6', { visibility: 'Public', level: 'Intermediate', algorithm: 'ECDSA' });
  const store1 = add('store', 'Production HSM', { storage: 'HSM', location: 'Primary datacentre' });
  const store2 = add('store', 'Application vault', { storage: 'Vault', location: 'EU region' });
  const systems = ['Public API', 'Payments gateway', 'Internal services', 'Customer portal', 'Legacy integration', 'Data warehouse'].map((name, idx) => add('system', name, { environment: 'Production', sensitivity: idx < 2 ? 'Critical' : 'High', retentionYears: idx < 2 ? '10' : '5' }));
  const names = ['api.example.org', '*.services.internal', 'payments.example.org', 'legacy.internal', 'portal.example.org', 'gateway.example.org', 'auth.services.internal', 'data.internal', 'staging.example.org', 'edge.example.org', 'metrics.internal', 'backup.internal'];
  const offsets = [-8, 12, 24, -2, 38, 58, 72, 89, 180, 210, 300, 340];
  const link = (source: string, target: string, type: RelationType) => { r = addRelation(r, source, target, type); };
  names.forEach((name, idx) => {
    const key = add('key', `${name} / TLS key`, { algorithm: idx === 3 ? 'RSA' : idx % 3 === 0 ? 'ECDSA' : 'RSA', size: idx === 3 ? '1024' : idx % 3 === 0 ? '256' : '2048', purpose: 'TLS', storage: idx === 3 ? 'File' : idx === 7 ? 'Unknown' : idx % 2 ? 'Vault' : 'HSM', rotationDays: '90', lastRotated: date(idx < 3 ? -150 : -30), sensitivity: idx === 2 ? 'Critical' : 'High', retentionYears: idx === 2 ? '10' : '5' });
    const cert = add('certificate', name, { subject: `CN=${name}`, sans: name, issuer: idx % 3 === 0 ? 'Let’s Encrypt E6' : idx % 3 === 1 ? 'Internal Root CA' : 'DigiCert Global G2', serial: `04:8A:2C:${String(idx + 10)}:F1`, notBefore: date(-90), notAfter: date(offsets[idx] ?? 365), algorithm: idx === 3 ? 'RSA' : idx % 3 === 0 ? 'ECDSA' : 'RSA', size: idx === 3 ? '1024' : idx % 3 === 0 ? '256' : '2048', signature: idx === 3 ? 'SHA-1' : 'SHA-256', wildcard: name.startsWith('*') ? 'Yes' : 'No', environment: idx === 8 ? 'Staging' : 'Production', sensitivity: idx === 2 ? 'Critical' : 'High', retentionYears: idx === 2 ? '10' : '5' });
    link(idx % 3 === 0 ? ca3 : idx % 3 === 1 ? ca2 : ca1, cert, 'issues'); link(key, cert, 'backs'); link(systems[idx % 6] ?? '', cert, 'uses'); link(idx % 2 ? store2 : store1, key, 'holds');
    if (idx !== 3 && idx !== 7) { link(idx % 2 ? owner1 : owner2, cert, 'owns'); link(owner2, key, 'owns'); }
    if (idx === 1) { link(systems[0] ?? '', cert, 'uses'); link(systems[4] ?? '', key, 'uses'); }
  });
  ['Payment provider credential', 'Analytics service token', 'Database access credential', 'Deployment token'].forEach((name, idx) => {
    const secret = add('secret', name, { secretType: idx === 0 ? 'API key' : 'Token', consumingSystem: r.items.find(i => i.id === systems[idx])?.name ?? '', rotationDays: '60', lastRotated: date(idx < 2 ? -100 : -20) }); link(systems[idx] ?? '', secret, 'uses'); if (idx !== 1) link(owner2, secret, 'owns');
  });
  const endpoint = add('endpoint', 'legacy.internal:443', { host: 'legacy.internal', port: '443', tls: 'TLS 1.0, TLS 1.2', ciphers: 'TLS_RSA_WITH_3DES_EDE_CBC_SHA' }); link(systems[4] ?? '', endpoint, 'uses');
  return { ...r, example: true };
}
