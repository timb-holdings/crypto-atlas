// The Crypto Atlas's small renderers, with the kit's shared ones.
import type { ReactNode } from 'react';
import { Lnk, useAA, type Any } from '../kit/ui';
export * from '../kit/ui';

/** sheet numbers: the relationship graph first, as every atlas opens on its map */
export const SHEET_NO: Record<string, string> = { map: '01', overview: '02', register: '03', analyses: '04', expiry: '05', weak: '06', ownerless: '07', rotation: '08', reuse: '09',
  exposure: '10', ca: '11', quantum: '12', risk: '13', ask: '14', revisions: '15' };
export const SHEET_NAME: Record<string, string> = { map: 'Relationship graph', overview: 'Estate overview', register: 'Cryptographic register', analyses: 'Risk analyses', expiry: 'Expiry runway',
  weak: 'Weak and deprecated crypto', ownerless: 'Ownerless items', rotation: 'Rotation overdue', reuse: 'Key reuse and wildcard sprawl', exposure: 'Private key exposure', ca: 'CA concentration',
  quantum: 'Post-quantum readiness', risk: 'Risk priority', ask: 'Ask the register', revisions: 'Revisions', settings: 'Settings', data: 'Data' };
/** the analyses' short tab labels */
export const TAB_NAME: Record<string, string> = { expiry: 'Expiry', weak: 'Weak crypto', ownerless: 'Ownerless', rotation: 'Rotation', reuse: 'Reuse', exposure: 'Key exposure', ca: 'CA concentration', quantum: 'Post-quantum' };

/** a page with its sheet head */
export function Page({ n, title, lede, wide, children }: { n: string; title: string; lede?: ReactNode; wide?: boolean; children: ReactNode }) {
  return <div className="page" style={wide ? { maxWidth: 'none' } : undefined}><div className="sheethd"><div className="sn">SHEET {n}</div><h1>{title}</h1>{lede ? <p>{lede}</p> : null}</div>{children}</div>;
}
/** the original's status chip: critical, warning or healthy */
export function Tone({ text, tone }: { text: string; tone?: string }) {
  return <span className={'tone' + (tone ? ' t-' + tone : '')}>{text}</span>;
}
export function Status({ item }: { item: Any }) {
  const { A } = useAA();
  const [t, tone] = A.statusOf(item);
  return <Tone text={t} tone={tone} />;
}
/** a risk band, coloured as a severity */
export function Band({ b }: { b: string }) {
  return <span className={'band b-' + b}>{b}</span>;
}
/** any record by its name, with its ID muted before it */
export function Ref({ id, none }: { id: string; none?: ReactNode }) {
  const { A } = useAA();
  if (!id) return <span className="mono-muted">{none ?? 'None'}</span>;
  if (!A.item(id)) return <span className="bad">{id} (unknown)</span>;
  return <><span className="mono-muted">{id}</span> <Lnk id={id} text={A.label(id)} /></>;
}
export function Refs({ ids, max = 12, none }: { ids: string[]; max?: number; none?: ReactNode }) {
  if (!ids || !ids.length) return <span className="mono-muted">{none ?? 'None'}</span>;
  return <>{ids.slice(0, max).map((i, k) => <span key={i}>{k ? ', ' : ''}<Ref id={i} /></span>)}{ids.length > max ? <span className="mono-muted"> and {ids.length - max} more</span> : null}</>;
}
/** the owners of a record, or the original's Unassigned */
export function Owners({ id }: { id: string }) {
  const { A } = useAA();
  const o = A.owners(id);
  if (o.length) return <>{o.map((x: Any, k: number) => <span key={x.id}>{k ? ', ' : ''}<Lnk id={x.id} text={x.name} /></span>)}</>;
  return <span className="mono-muted">{A.kindOf(id) === 'owner' ? '·' : 'Unassigned'}</span>;
}
