// Sheet A, register data, and Sheet 15, revisions: the kit's, with this atlas's schema.
// A register saved by the web atlas has no settings block; it takes this one's.
import { DataSheet as KitData, RevisionsSheet as KitRevisions } from '../app/Store';
import { useAA, type Any } from './ui';

function Schema() {
  const { A } = useAA();
  return (
    <dl>
      <dt>meta</dt><dd><code>title</code>, <code>org</code>, <code>preparedBy</code>, <code>note</code>. The web atlas's own files have none; this one is kept when one is loaded.</dd>
      <dt>version</dt><dd>Always <code>1</code>.</dd>
      <dt>items[]</dt><dd><code>id</code> (the type's prefix and a number: {A.entityTypes.map((t: string) => A.configs[t].prefix).join(', ')}), <code>type</code> ({A.entityTypes.join(', ')}), <code>name</code>, <code>fields</code> {'{key: text}'}, <code>externalRefs</code>.</dd>
      {A.entityTypes.map((t: string) => <Frag key={t} t={t} />)}
      <dt>relationships[]</dt><dd><code>id</code> (REL- and a UUID), <code>source</code>, <code>target</code>, <code>type</code>: {A.RELATION_TYPES.map((r: string) => A.relationConstraints[r].source.join('/') + ' ' + r + ' ' + (r === 'owns' ? 'any' : A.relationConstraints[r].target.join('/'))).join('; ')}.</dd>
      <dt>rules</dt><dd><code>rsaMinimum</code>, <code>deprecated[]</code>, <code>quantum[]</code>.</dd>
      <dt>options, counters, example, updatedAt</dt><dd>Values remembered for each field, the last number used for each prefix (a deleted ID is never reused), whether this is the example register, and when it last changed.</dd>
      <dt>Metadata only</dt><dd>Anything that looks like a private key, token, password or connection string is refused, here as on every form.</dd>
    </dl>);
}
function Frag({ t }: { t: string }) {
  const { A } = useAA();
  return <><dt className="sub">{A.configs[t].label}</dt><dd>{[...A.configs[t].fields, ...A.commonFields].map((f: Any, k: number) => <span key={f.key}>{k ? ', ' : ''}<code>{f.key}</code></span>)}</dd></>;
}

export function DataSheet() {
  const { A } = useAA();
  // a register from the web atlas carries no settings block: keep this one's
  const decode = async (t: string) => { const o = JSON.parse(t); if (o && typeof o === 'object' && !o.meta) o.meta = A.clone(A.DB.meta); return JSON.stringify(o); };
  return <KitData schema={<Schema />} title="Choose a Crypto Atlas register" decode={decode}
    summary={D => A.plural(D.items.length, 'record') + ', ' + A.plural(D.relationships.length, 'relationship')} />;
}
export const RevisionsSheet = () => <KitRevisions n="15" />;
