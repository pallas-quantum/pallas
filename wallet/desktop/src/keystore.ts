// Password-encrypted keystore for the 64-byte master seed.
// scrypt (N=2^17, r=8, p=1) derives a 32-byte key; AES-256-GCM encrypts the seed.
// The address is stored in clear so the lock screen can show which wallet it is.

import { createCipheriv, createDecipheriv, randomBytes, scrypt as scryptCb } from 'node:crypto';

export type Keystore = {
  version: 1;
  address: string;
  kdf: { name: 'scrypt'; N: number; r: number; p: number; salt: string };
  cipher: { name: 'aes-256-gcm'; iv: string; tag: string };
  ciphertext: string;
};

const PARAMS = { N: 1 << 17, r: 8, p: 1 };
const AAD = Buffer.from('PALLAS-KEYSTORE-v1');

function deriveKey(password: string, salt: Buffer, p: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize('NFKC'), salt, 32, { N: p.N, r: p.r, p: p.p, maxmem: 256 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function encryptSeed(seed: Uint8Array, password: string, address: string, params = PARAMS): Promise<Keystore> {
  const salt = randomBytes(32);
  const iv = randomBytes(12);
  const key = await deriveKey(password, salt, params);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(AAD);
  const ciphertext = Buffer.concat([cipher.update(seed), cipher.final()]);
  key.fill(0);
  return {
    version: 1,
    address,
    kdf: { name: 'scrypt', ...params, salt: salt.toString('hex') },
    cipher: { name: 'aes-256-gcm', iv: iv.toString('hex'), tag: cipher.getAuthTag().toString('hex') },
    ciphertext: ciphertext.toString('hex'),
  };
}

export class WrongPassword extends Error {
  constructor() {
    super('Wrong password.');
  }
}

export async function decryptSeed(ks: Keystore, password: string): Promise<Uint8Array> {
  if (ks.version !== 1 || ks.kdf.name !== 'scrypt' || ks.cipher.name !== 'aes-256-gcm') throw new Error('Unsupported keystore format.');
  const key = await deriveKey(password, Buffer.from(ks.kdf.salt, 'hex'), ks.kdf);
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ks.cipher.iv, 'hex'));
    decipher.setAAD(AAD);
    decipher.setAuthTag(Buffer.from(ks.cipher.tag, 'hex'));
    return new Uint8Array(Buffer.concat([decipher.update(Buffer.from(ks.ciphertext, 'hex')), decipher.final()]));
  } catch {
    throw new WrongPassword();
  } finally {
    key.fill(0);
  }
}

export function isKeystore(v: unknown): v is Keystore {
  const k = v as Keystore;
  return !!k && k.version === 1 && typeof k.address === 'string' && typeof k.ciphertext === 'string' && !!k.kdf && !!k.cipher;
}
