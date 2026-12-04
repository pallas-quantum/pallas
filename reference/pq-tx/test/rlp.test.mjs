import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, RlpError } from '../src/rlp.mjs';
import { fromHex, toHex, uintToBytes, utf8 } from '../src/bytes.mjs';

// Vectors from the Ethereum RLP spec / ethereum/tests RLPTests/rlptest.json.
const vectors = [
  ['empty string', new Uint8Array(0), '80'],
  ['"dog"', utf8('dog'), '83646f67'],
  ['["cat","dog"]', [utf8('cat'), utf8('dog')], 'c88363617483646f67'],
  ['empty list', [], 'c0'],
  ['integer 0', uintToBytes(0n), '80'],
  ['byte 0x00', Uint8Array.of(0), '00'],
  ['byte 0x0f', Uint8Array.of(15), '0f'],
  ['integer 1024', uintToBytes(1024n), '820400'],
  ['set theory [ [], [[]], [ [], [[]] ] ]', [[], [[]], [[], [[]]]], 'c7c0c1c0c3c0c1c0'],
  [
    '56-byte string (long form)',
    utf8('Lorem ipsum dolor sit amet, consectetur adipisicing elit'),
    'b8384c6f72656d20697073756d20646f6c6f722073697420616d65742c20636f6e7365637465747572206164697069736963696e6720656c6974',
  ],
];

for (const [name, item, hex] of vectors) {
  test(`encode/decode ${name}`, () => {
    assert.equal(toHex(encode(item)), hex);
    assert.deepEqual(decode(fromHex(hex)), item);
  });
}

const nonCanonical = [
  ['single byte < 0x80 with string header', '8100'],
  ['long string form for 1-byte payload', 'b80161'],
  ['long string length with leading zero', 'b900384c6f72656d'],
  ['long list form for short list', 'f80180'],
  ['trailing bytes', '8080'],
  ['string overruns input', '83646f'],
  ['list item overruns list', 'c283646f67'],
  ['length-of-length too large', 'bf0000000000000001'],
  ['empty input', ''],
];

for (const [name, hex] of nonCanonical) {
  test(`decode rejects ${name}`, () => {
    assert.throws(() => decode(fromHex(hex)), RlpError);
  });
}
