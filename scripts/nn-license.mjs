import nacl from 'tweetnacl';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const keysDir = path.join(root, 'keys');
const secretPath = path.join(keysDir, 'secret.hex');
const publicPath = path.join(keysDir, 'public.hex');

function hexToBytes(hex) {
  if (hex.length % 2 !== 0) throw new Error('hex inválido');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToHex(bytes) {
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

function asciiToBytes(text) {
  return Uint8Array.from(text.split('').map((c) => c.charCodeAt(0)));
}

const [, , cmd, ...args] = process.argv;
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] ?? fallback : fallback;
};

if (cmd === 'keygen') {
  const pair = nacl.sign.keyPair();
  fs.mkdirSync(keysDir, { recursive: true });
  fs.writeFileSync(secretPath, bytesToHex(pair.secretKey), { mode: 0o600 });
  fs.writeFileSync(publicPath, bytesToHex(pair.publicKey));
  console.log('PUBLIC_KEY_HEX=' + bytesToHex(pair.publicKey));
  console.log('Guardada clave privada en keys/secret.hex — NO LA SUBAS A INTERNET');
} else if (cmd === 'sign') {
  if (!fs.existsSync(secretPath)) throw new Error('Falta keys/secret.hex: ejecuta keygen primero');
  const secret = hexToBytes(fs.readFileSync(secretPath, 'utf8').trim());
  const id = flag('id', 'cliente-01');
  const email = flag('email', '');
  const pack = flag('pack', '');
  const plan = pack ? `pack:${pack}` : 'vip';
  const issued = new Date().toISOString();
  const expires = flag('expires', 'none');
  const emailHash = email
    ? createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
    : '';
  const payload = email
    ? `v2|${id}|${plan}|${issued}|${expires}|${emailHash}`
    : `v1|${id}|${plan}|${issued}|${expires}`;
  const signature = nacl.sign.detached(asciiToBytes(payload), secret);
  const key = `NN1.${bytesToHex(asciiToBytes(payload))}.${bytesToHex(signature)}`;
  console.log(`LICENCIA PARA ${id}${email ? ` (${email.trim().toLowerCase()})` : ''}:`);
  console.log(key);
  if (email) console.log('Hash del correo: ' + emailHash);
} else {
  console.log('Uso: node scripts/nn-license.mjs keygen');
  console.log('     node scripts/nn-license.mjs sign --id CLIENTE [--email CORREO] [--pack retos] [--expires ISO]');
}
