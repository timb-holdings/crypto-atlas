// Reading a public X.509 certificate (PEM) into register fields, as the original's
// Paste PEM does. The original used a library; this is a small DER reader of its own,
// so the app carries no extra dependency. Only the public certificate is read: a
// private key is refused, and the PEM itself is never stored.
import { assertSafe, type Fields } from './model';

type Node = { tag: number; start: number; len: number; hdr: number; kids?: Node[] };

function read(b: Uint8Array, at: number): Node {
  const tag = b[at];
  let len = b[at + 1], hdr = 2;
  if (len & 0x80) {
    const n = len & 0x7f; if (n < 1 || n > 4) throw new Error('This certificate could not be parsed.');
    len = 0; for (let i = 0; i < n; i++) len = len * 256 + b[at + 2 + i];
    hdr = 2 + n;
  }
  if (at + hdr + len > b.length) throw new Error('This certificate could not be parsed.');
  return { tag, start: at, len, hdr };
}
/** the children of a constructed node */
function kids(b: Uint8Array, n: Node): Node[] {
  if (n.kids) return n.kids;
  const out: Node[] = []; let at = n.start + n.hdr; const end = at + n.len;
  while (at < end) { const k = read(b, at); out.push(k); at = k.start + k.hdr + k.len; }
  return (n.kids = out);
}
const body = (b: Uint8Array, n: Node) => b.subarray(n.start + n.hdr, n.start + n.hdr + n.len);

function oid(bytes: Uint8Array): string {
  const out: number[] = [Math.floor(bytes[0] / 40), bytes[0] % 40];
  let v = 0;
  for (let i = 1; i < bytes.length; i++) { v = v * 128 + (bytes[i] & 0x7f); if (!(bytes[i] & 0x80)) { out.push(v); v = 0; } }
  return out.join('.');
}
function str(b: Uint8Array, n: Node): string {
  const x = body(b, n);
  if (n.tag === 0x1e) { let s = ''; for (let i = 0; i + 1 < x.length; i += 2) s += String.fromCharCode(x[i] * 256 + x[i + 1]); return s; }
  if (n.tag === 0x0c) return new TextDecoder().decode(x);
  return Array.from(x, c => String.fromCharCode(c)).join('');
}
const hex = (x: Uint8Array) => Array.from(x, c => c.toString(16).padStart(2, '0').toUpperCase()).join(':');

const ATTR: Record<string, string> = { '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.5': 'serialNumber', '1.2.840.113549.1.9.1': 'E', '0.9.2342.19200300.100.1.25': 'DC' };
function dn(b: Uint8Array, n: Node): string {
  return kids(b, n).flatMap(set => kids(b, set).map(atv => { const [t, v] = kids(b, atv); const o = oid(body(b, t)); return (ATTR[o] || o) + '=' + str(b, v); })).join(', ');
}
function time(b: Uint8Array, n: Node): string {
  const s = str(b, n);
  const m = n.tag === 0x17 ? s.match(/^(\d{2})(\d{2})(\d{2})/) : s.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) throw new Error('This certificate could not be parsed.');
  const y = n.tag === 0x17 ? (+m[1] >= 50 ? 1900 : 2000) + +m[1] : +m[1];
  return y + '-' + m[2] + '-' + m[3];
}

const KEY_ALG: Record<string, string> = { '1.2.840.113549.1.1.1': 'RSA', '1.2.840.113549.1.1.10': 'RSA', '1.2.840.10045.2.1': 'ECDSA', '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448', '1.2.840.10040.4.1': 'DSA',
  '2.16.840.1.101.3.4.3.17': 'ML-DSA', '2.16.840.1.101.3.4.3.18': 'ML-DSA', '2.16.840.1.101.3.4.3.19': 'ML-DSA' };
const ML_SIZE: Record<string, string> = { '2.16.840.1.101.3.4.3.17': '44', '2.16.840.1.101.3.4.3.18': '65', '2.16.840.1.101.3.4.3.19': '87' };
const CURVE: Record<string, string> = { '1.2.840.10045.3.1.7': '256', '1.3.132.0.34': '384', '1.3.132.0.35': '521', '1.3.132.0.10': '256' };
const SIG_ALG: Record<string, string> = {
  '1.2.840.113549.1.1.4': 'MD5', '1.2.840.113549.1.1.5': 'SHA-1', '1.2.840.113549.1.1.11': 'SHA-256', '1.2.840.113549.1.1.12': 'SHA-384', '1.2.840.113549.1.1.13': 'SHA-512', '1.2.840.113549.1.1.10': 'RSASSA-PSS',
  '1.2.840.10045.4.1': 'SHA-1', '1.2.840.10045.4.3.2': 'SHA-256', '1.2.840.10045.4.3.3': 'SHA-384', '1.2.840.10045.4.3.4': 'SHA-512', '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
  '2.16.840.1.101.3.4.3.17': 'ML-DSA', '2.16.840.1.101.3.4.3.18': 'ML-DSA', '2.16.840.1.101.3.4.3.19': 'ML-DSA' };

function der(pem: string): Uint8Array {
  const m = pem.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/);
  if (!m) throw new Error('Paste a public X.509 PEM certificate, not a private key.');
  const b64 = m[1].replace(/[^A-Za-z0-9+/=]/g, '');
  let bin: string; try { bin = atob(b64); } catch { throw new Error('This certificate could not be parsed.'); }
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

/** the register fields and a record name from a public certificate */
export function parsePEM(pem: string): { name: string; fields: Fields } {
  assertSafe(pem);
  if (!pem.includes('-----BEGIN CERTIFICATE-----')) throw new Error('Paste a public X.509 PEM certificate, not a private key.');
  const b = der(pem);
  try {
    const cert = read(b, 0); if (cert.tag !== 0x30) throw new Error('x');
    const [tbs, sigAlg] = kids(b, cert);
    const t = kids(b, tbs); let i = 0;
    if (t[0].tag === 0xa0) i++;
    const serial = t[i], issuer = t[i + 2], validity = t[i + 3], subject = t[i + 4], spki = t[i + 5];
    const [nb, na] = kids(b, validity);
    const [algId, keyBits] = kids(b, spki);
    const algParts = kids(b, algId), keyOid = oid(body(b, algParts[0]));
    const algorithm = KEY_ALG[keyOid] || keyOid;
    let size = '';
    if (algorithm === 'RSA') {
      const bits = body(b, keyBits).subarray(1); const seq = read(bits, 0); const mod = kids(bits, seq)[0]; let mb = body(bits, mod);
      while (mb.length > 1 && mb[0] === 0) mb = mb.subarray(1);
      size = String((mb.length - 1) * 8 + Math.floor(Math.log2(mb[0])) + 1);
    } else if (algorithm === 'ECDSA' && algParts[1] && algParts[1].tag === 0x06) size = CURVE[oid(body(b, algParts[1]))] || '';
    else if (algorithm === 'Ed25519') size = '256';
    else if (algorithm === 'Ed448') size = '456';
    else if (algorithm === 'ML-DSA') size = ML_SIZE[keyOid] || '';
    const sigOid = oid(body(b, kids(b, sigAlg)[0]));
    let sans: string[] = [];
    const ext = t.slice(i + 6).find(n => n.tag === 0xa3);
    if (ext) kids(b, kids(b, ext)[0]).forEach(e => {
      const parts = kids(b, e);
      if (oid(body(b, parts[0])) !== '2.5.29.17') return;
      const oct = body(b, parts[parts.length - 1]); const seq = read(oct, 0);
      sans = kids(oct, seq).map(g => g.tag === 0x87 ? Array.from(body(oct, g)).join('.') : str(oct, g));
    });
    const subj = dn(b, subject), cn = (subj.match(/CN=([^,]+)/) || [])[1];
    const fields: Fields = { subject: subj, sans: sans.join(', '), issuer: dn(b, issuer), serial: hex(body(b, serial)), notBefore: time(b, nb), notAfter: time(b, na),
      algorithm, size, signature: SIG_ALG[sigOid] || sigOid, wildcard: subj.includes('*.') || sans.some(s => s.includes('*.')) ? 'Yes' : 'No' };
    assertSafe(fields);
    return { name: (cn || subj || 'Certificate').trim(), fields };
  } catch (e) {
    if (e instanceof Error && /^Rejected/.test(e.message)) throw e;
    throw new Error('This certificate could not be parsed.');
  }
}
