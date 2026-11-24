import nacl from 'tweetnacl';
import * as Crypto from 'expo-crypto';
import { PACK_IDS, type PackId } from './types';

/**
 * Licencias offline con firma Ed25519, opcionalmente ligadas a un correo.
 *
 * Formato: NN1.<payload_en_hex>.<firma_en_hex>
 * v1: "v1|<id>|<plan>|<emitida ISO>|<vence ISO o none>"
 * v2: "v2|<id>|<plan>|<emitida ISO>|<vence ISO o none>|<sha256(email en minúsculas)>"
 * plan = "vip" o "pack:<id>" (romance, picante, invitaciones, retos, sorpresas, reconciliacion)
 *
 * El correo viaja como hash: quien tenga el código no ve la dirección.
 * La app solo lleva la clave PÚBLICA; la privada se queda en tu máquina.
 */

export const PUBLIC_KEY_HEX = 'bf8ba839ffef3e175932e812d05ae1bbdcddcce081abfa2abe19b4630ff0dcb8';

export type License = {
  version: 'v1' | 'v2';
  id: string;
  plan: 'vip' | 'pack';
  packId: PackId | null;
  issuedAt: string;
  expiresAt: string | null;
  emailHash: string | null;
  raw: string;
};

const PREFIX = 'NN1';

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error('hex inválido');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    const byte = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(byte)) throw new Error('hex inválido');
    out[i] = byte;
  }
  return out;
}

function bytesToAscii(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) out += String.fromCharCode(b);
  return out;
}

/** Normaliza y hashea el correo igual que el script de emisión. */
export async function hashEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, normalized);
}

/**
 * @param expectedEmailHash si se pasa, una licencia v2 solo es válida cuando
 *                          su hash coincide (el usuario escribió el mismo correo).
 */
export function parseLicense(key: string, expectedEmailHash?: string | null): License | null {
  try {
    const clean = key.replace(/\s+/g, '');
    const parts = clean.split('.');
    if (parts.length !== 3 || parts[0] !== PREFIX) return null;

    const payload = hexToBytes(parts[1]);
    const signature = hexToBytes(parts[2]);
    const publicKey = hexToBytes(PUBLIC_KEY_HEX);
    if (publicKey.length !== 32 || signature.length !== 64) return null;
    if (!nacl.sign.detached.verify(payload, signature, publicKey)) return null;

    const fields = bytesToAscii(payload).split('|');
    const version = fields[0];
    if ((version !== 'v1' && version !== 'v2') || fields.length !== (version === 'v2' ? 6 : 5)) {
      return null;
    }

    const [, id, rawPlan, issuedAt, expiresRaw, emailHash] = fields;
    if (!id) return null;

    let plan: License['plan'];
    let packId: PackId | null = null;
    if (rawPlan === 'vip') {
      plan = 'vip';
    } else if (rawPlan.startsWith('pack:')) {
      const candidate = rawPlan.slice(5) as PackId;
      if (!PACK_IDS.includes(candidate)) return null;
      plan = 'pack';
      packId = candidate;
    } else {
      return null;
    }

    if (version === 'v2') {
      if (!/^[0-9a-f]{64}$/.test(emailHash)) return null;
      if (expectedEmailHash && emailHash.toLowerCase() !== expectedEmailHash.toLowerCase()) return null;
    }

    const expiresAt = expiresRaw === 'none' ? null : expiresRaw;
    if (expiresAt) {
      const expiry = Date.parse(expiresAt);
      if (Number.isNaN(expiry) || Date.now() > expiry) return null;
    }

    return {
      version,
      id,
      plan,
      packId,
      issuedAt,
      expiresAt,
      emailHash: version === 'v2' ? emailHash.toLowerCase() : null,
      raw: clean,
    };
  } catch {
    return null;
  }
}

export function isValidLicense(key: string, expectedEmailHash?: string | null): boolean {
  return parseLicense(key, expectedEmailHash) !== null;
}
