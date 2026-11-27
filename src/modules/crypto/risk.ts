// The Crypto Atlas risk model (atlas-risk-v1), carried over one for one: a fixed,
// metadata-only likelihood and impact score for each record. It ranks what to fix
// first; it is not a probability of compromise or failure.
import { analyses, blastRadius, daysUntil, findings, owned, pqScore, systemsUsing, weakReasons, type AnalysisId, type Finding, type Item, type Register } from './model';

export type RiskBand = 'Low' | 'Moderate' | 'High' | 'Critical';
export type RiskConfidence = 'High' | 'Medium' | 'Low';
export type RiskResponse = 'Immediate' | 'Next 30 days' | 'Next 90 days' | 'Planned' | 'Monitor';

export interface RiskDriver { analysis: AnalysisId; evidence: string; likelihood: number; }
export interface RecordRisk {
  id: string; name: string; type: Item['type'];
  score: number; band: RiskBand; likelihood: number; impact: number; impactBasis: string;
  confidence: RiskConfidence; missingMetadata: string[]; drivers: RiskDriver[];
  affectedSystemIds: string[]; dependentRecordCount: number; ownerIds: string[];
  response: RiskResponse; recommendedAction: string;
}
export interface RiskAssessment {
  model: { name: string; version: string; formula: string; bands: Record<RiskBand, string>; interpretation: string };
  summary: { assessedRecords: number; critical: number; high: number; moderate: number; low: number; lowConfidence: number };
  records: RecordRisk[];
}

export const expectedFields: Partial<Record<Item['type'], string[]>> = {
  certificate: ['notAfter', 'algorithm', 'sensitivity'],
  key: ['algorithm', 'storage', 'rotationDays', 'lastRotated', 'sensitivity'],
  secret: ['rotationDays', 'lastRotated', 'sensitivity'],
  ca: ['algorithm', 'level'],
  store: ['storage'],
  system: ['environment', 'sensitivity'],
  endpoint: ['tls', 'ciphers', 'sensitivity'],
};

const sensitivityLevels: Record<string, number> = { Low: 1, Medium: 2, High: 4, Critical: 5 };
const round = (value: number) => Math.round(value * 10) / 10;

function bandFor(score: number): RiskBand {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Moderate';
  return 'Low';
}
function responseFor(score: number, band: RiskBand): RiskResponse {
  if (band === 'Critical') return 'Immediate';
  if (band === 'High') return 'Next 30 days';
  if (band === 'Moderate') return 'Next 90 days';
  return score > 0 ? 'Planned' : 'Monitor';
}

function driverLikelihood(register: Register, analysis: AnalysisId, finding: Finding, now: Date): number {
  const item = finding.item;
  if (analysis === 'expiry') {
    const days = daysUntil(item.fields['notAfter'], now);
    if (days === null) return 1;
    if (days < 0) return 5;
    if (days <= 7) return 4.5;
    if (days <= 30) return 4;
    if (days <= 60) return 2.5;
    return 1.5;
  }
  if (analysis === 'weak') return Math.min(4.5, 3 + weakReasons(item, register.rules).length * 0.5);
  if (analysis === 'ownerless') return 0.5;
  if (analysis === 'rotation') {
    if (finding.reason === 'Rotation schedule unknown') return 1;
    const interval = Number(item.fields['rotationDays']);
    const since = daysUntil(item.fields['lastRotated'], now);
    const overdue = since === null ? 0 : Math.max(0, -since - interval);
    return Math.min(3, 2 + overdue / 180);
  }
  if (analysis === 'reuse') return Math.min(3.5, 1.5 + systemsUsing(register, item.id).length * 0.5);
  if (analysis === 'exposure') return (item.fields['storage'] ?? '').toLowerCase() === 'file' ? 4 : 3;
  if (analysis === 'ca') {
    const issued = register.relationships.filter(r => r.type === 'issues' && r.source === item.id).length;
    return issued ? Math.min(2, 0.5 + issued * 0.25) : 0;
  }
  if (analysis === 'quantum') return Math.min(3, 1 + pqScore(register, item) / 20);
  return 0;
}

function recommendedAction(driver: RiskDriver | undefined, item: Item, now: Date): string {
  if (!driver) return 'Keep the metadata current and monitor through the existing analyses.';
  switch (driver.analysis) {
    case 'expiry':
      return item.fields['notAfter'] && (daysUntil(item.fields['notAfter'], now) ?? 1) < 0
        ? 'Replace or renew the certificate immediately, then validate every dependent system.'
        : 'Renew and deploy the certificate before its not-after date; validate every dependent system.';
    case 'weak': return 'Migrate to approved algorithms and protocol versions under the current analysis rules.';
    case 'ownerless': return 'Assign an accountable owner and agree the remediation and review schedule.';
    case 'rotation': return 'Rotate the credential, record the rotation date and set a monitored schedule.';
    case 'reuse': return 'Issue distinct credentials for independent systems and reduce wildcard scope.';
    case 'exposure': return 'Move key material to managed HSM, KMS or vault storage and rotate the key.';
    case 'ca': return 'Test revocation and alternate issuance for every dependent certificate and system.';
    case 'quantum': return 'Prioritise a post-quantum migration using data sensitivity, retention and dependencies.';
  }
}

/** Deterministic, metadata-only risk prioritisation: a relative decision aid, not a probability. */
export function assessRisk(register: Register, now = new Date()): RiskAssessment {
  const findingsByItem = new Map<string, { analysis: AnalysisId; finding: Finding }[]>();
  for (const analysis of analyses) {
    for (const finding of findings(register, analysis.id, now)) {
      const existing = findingsByItem.get(finding.item.id) ?? [];
      existing.push({ analysis: analysis.id, finding });
      findingsByItem.set(finding.item.id, existing);
    }
  }
  const records = register.items.filter(item => item.type !== 'owner').map(item => {
    const drivers = (findingsByItem.get(item.id) ?? []).map(({ analysis, finding }) => ({ analysis, evidence: finding.reason, likelihood: round(driverLikelihood(register, analysis, finding, now)) }))
      .filter(driver => driver.likelihood > 0).sort((a, b) => b.likelihood - a.likelihood || a.analysis.localeCompare(b.analysis));
    const likelihood = round(Math.min(5, drivers.reduce((total, driver) => total + driver.likelihood, 0)));
    const dependencies = blastRadius(register, item.id);
    const dependentSystems = dependencies.filter(dependency => dependency.type === 'system');
    const affectedSystemIds = item.type === 'system' ? [item.id] : dependentSystems.map(system => system.id);
    const sensitivityItems = [item, ...dependentSystems];
    const impactBase = Math.max(...sensitivityItems.map(candidate => sensitivityLevels[candidate.fields['sensitivity'] ?? 'Medium'] ?? 2));
    const highestSensitivity = sensitivityItems.find(candidate => (sensitivityLevels[candidate.fields['sensitivity'] ?? 'Medium'] ?? 2) === impactBase)?.fields['sensitivity'] ?? 'Medium';
    const dependencyUplift = dependencies.length >= 2 ? 1 : 0;
    const impact = Math.min(5, impactBase + dependencyUplift);
    const score = Math.round(likelihood * impact * 4);
    const band = bandFor(score);
    const missingMetadata = (expectedFields[item.type] ?? []).filter(field => !item.fields[field]?.trim());
    const confidence: RiskConfidence = missingMetadata.length === 0 ? 'High' : missingMetadata.length === 1 ? 'Medium' : 'Low';
    const impactBasis = `${highestSensitivity} sensitivity · ${dependencies.length} dependent record${dependencies.length === 1 ? '' : 's'}${dependencyUplift ? ' · +1 dependency uplift' : ''}`;
    return {
      id: item.id, name: item.name, type: item.type, score, band, likelihood, impact, impactBasis, confidence, missingMetadata, drivers,
      affectedSystemIds, dependentRecordCount: dependencies.length, ownerIds: owned(register, item.id).map(owner => owner.id),
      response: responseFor(score, band), recommendedAction: recommendedAction(drivers[0], item, now),
    } satisfies RecordRisk;
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  return {
    model: {
      name: 'Crypto Atlas likelihood and impact risk model',
      version: 'atlas-risk-v1',
      formula: 'score = round(likelihood × impact × 4); likelihood is the sum of finding weights capped at 5, impact is 1–5 from sensitivity plus one point for two or more dependent records, capped at 5.',
      bands: { Low: '0–24', Moderate: '25–49', High: '50–74', Critical: '75–100' },
      interpretation: 'Relative remediation priority, not a probability. Use drivers, affected systems, confidence and response windows to explain the score.',
    },
    summary: {
      assessedRecords: records.length,
      critical: records.filter(record => record.band === 'Critical').length,
      high: records.filter(record => record.band === 'High').length,
      moderate: records.filter(record => record.band === 'Moderate').length,
      low: records.filter(record => record.band === 'Low').length,
      lowConfidence: records.filter(record => record.confidence === 'Low').length,
    },
    records,
  };
}
