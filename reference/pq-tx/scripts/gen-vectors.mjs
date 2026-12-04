// Generates vectors/pqtx-v1.json: deterministic (rnd = 0) PQ transaction test
// vectors that the Go node implementation must reproduce/accept in Phase 2.
// The keys below are PUBLIC TEST KEYS derived from a fixed, published seed.
// Never fund them on any network.
import { writeFileSync } from 'node:fs';
import { buildVectors } from '../test/fixtures.mjs';

const out = new URL('../vectors/pqtx-v1.json', import.meta.url);
writeFileSync(out, JSON.stringify(buildVectors(), null, 1) + '\n');
console.log(`wrote ${out.pathname}`);
