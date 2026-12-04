// Known-answer tests against NIST ACVP vectors (extracted by tools/extract_acvp_vectors.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { fromHex, toHex } from '../src/bytes.mjs';

const load = (name) => JSON.parse(readFileSync(new URL(`../vectors/${name}`, import.meta.url), 'utf8'));

const keygen = load('acvp-mldsa65-keygen.json');
test(`ACVP ML-DSA-65 keyGen (${keygen.tests.length} cases)`, () => {
  for (const t of keygen.tests) {
    const { publicKey, secretKey } = ml_dsa65.keygen(fromHex(t.seed));
    assert.equal(toHex(publicKey), t.pk.toLowerCase(), `tcId ${t.tcId} pk`);
    assert.equal(toHex(secretKey), t.sk.toLowerCase(), `tcId ${t.tcId} sk`);
  }
});

const sigver = load('acvp-mldsa65-sigver.json');
test(`ACVP ML-DSA-65 sigVer external/pure (${sigver.tests.length} cases)`, () => {
  for (const t of sigver.tests) {
    let ok;
    try {
      ok = ml_dsa65.verify(fromHex(t.signature), fromHex(t.message), fromHex(t.pk), { context: fromHex(t.context) });
    } catch {
      ok = false;
    }
    assert.equal(ok, t.testPassed, `tcId ${t.tcId} (${t.reason})`);
  }
});
