# PQ Transaction & Account Specification (pqtx-v1)

Status: **Draft — Phase 1.** Reference implementation: `reference/pq-tx/` (all rules below marked *[ref]* are implemented and tested there). Rules marked *[node]* are stateful and will be implemented in the node in Phase 2.

## 1. Goals

- Every transaction is authenticated by ML-DSA-65 (NIST FIPS 204). No ECDSA-authenticated transaction is valid on any Pallas network, from genesis.
- Signatures are domain-separated by chain ID and by a Pallas-specific context string.
- Each transaction has exactly one valid byte encoding (no hash malleability by third parties).
- Accounts can rotate their key without changing address.

## 2. Primitives

| Item | Value |
|---|---|
| Signature scheme | ML-DSA-65, FIPS 204, *pure* (not HashML-DSA), external interface (Alg. 2/3) |
| Context string `ctx` | ASCII `PALLAS-TX-v1` (15 bytes) |
| Public key / signature / secret key size | 1952 / 3309 / 4032 bytes |
| Hash | Keccak-256 (Ethereum variant), as used by the EVM |
| Scheme identifier | `0x01` = ML-DSA-65. Other values are invalid in v1. |

Signing randomness: wallets MUST use the default *hedged* mode (fresh `rnd`) for side-channel robustness. The deterministic mode (`rnd = 0`) is used only for published test vectors. Both produce signatures that every verifier accepts. *[ref]*

Validated against: 25 NIST ACVP keyGen vectors and 15 ACVP sigVer vectors (external/pure, with context), `reference/pq-tx/vectors/acvp-*.json`. *[ref]*

## 3. Key derivation (wallets)

```
keySeed_i = HKDF-SHA256(ikm = masterSeed, salt = "PALLAS-KDF-v1",
                        info = "ml-dsa-65/" || u32be(i), L = 32)
(pk_i, sk_i) = ML-DSA-65.KeyGen_internal(keySeed_i)        # FIPS 204 Alg. 6, ξ = keySeed_i
```

- `masterSeed` ≥ 32 bytes (planned: the 64-byte BIP-39 seed of a 24-word mnemonic). *[ref]*
- `i ∈ [0, 2^31−1]`. Only private (hardened-equivalent) derivation exists; there is no ML-DSA analogue of BIP-32 public derivation, so watch-only wallets need each public key exported.
- Key rotation in the wallet = moving to the next index and registering it (§6).

## 4. Authentication key and address

```
authKeyHash(scheme, pk) = keccak256("PALLAS-AUTHKEY-v1" || u8(scheme) || pk)
address(pk)             = authKeyHash(0x01, pk)[12:32]           # 20 bytes
```
*[ref]*

Addresses stay 20 bytes for EVM compatibility (`ADDRESS`, `CALLER`, ABI). See ADR-0005 for the collision-resistance trade-off.

## 5. Transaction type `0x50`

EIP-2718 typed transaction. Payload = `0x50 || rlp(fields)` with exactly 13 fields:

| # | Field | Encoding / constraint |
|---|---|---|
| 0 | `chainId` | uint, ≤ 32 bytes, must equal the network chain ID |
| 1 | `nonce` | uint, ≤ 8 bytes, ≤ 2^64−2 (EIP-2681) |
| 2 | `maxPriorityFeePerGas` | uint ≤ 32 bytes |
| 3 | `maxFeePerGas` | uint ≤ 32 bytes, ≥ field 2 |
| 4 | `gasLimit` | uint ≤ 8 bytes |
| 5 | `to` | empty (contract creation) or 20 bytes |
| 6 | `value` | uint ≤ 32 bytes |
| 7 | `data` | bytes |
| 8 | `accessList` | EIP-2930: list of `[address(20), [storageKey(32)…]]` |
| 9 | `from` | 20 bytes — explicit because after rotation it cannot be derived from `pk` |
| 10 | `scheme` | uint, must be `1` |
| 11 | `publicKey` | 1952 bytes |
| 12 | `signature` | 3309 bytes |

Integers use minimal big-endian encoding (zero = empty string); leading zero bytes are invalid. RLP must be canonical, and the decoder re-encodes the parsed transaction and requires byte equality. *[ref]*

```
signingMessage = 0x50 || rlp(fields[0..11])
signature      = ML-DSA-65.Sign(sk, M = signingMessage, ctx = "PALLAS-TX-v1")
txHash         = keccak256(0x50 || rlp(fields[0..12]))
```

The full encoding is signed (no pre-hash), so signature security does not also depend on keccak256 collision resistance. ML-DSA computes its own SHAKE256 message representative internally.

**Measured sizes** (from `vectors/pqtx-v1.json`): simple transfer **5,344 bytes**; contract creation with a 1-entry access list 5,387 bytes. An equivalent Ethereum EIP-1559 ECDSA transfer is ≈110 bytes.

**Malleability.** ML-DSA is designed to be strongly unforgeable (SUF-CMA), so only the key holder can produce a second valid signature for the same payload. A hedged re-signing by the owner yields a different `txHash` for the same nonce. Only one can be included, but wallets must track pending transactions by `(from, nonce)`, not by hash.

## 6. Sender authentication & key rotation

**KeyRegistry** is a predeployed contract in genesis at `0x000000000000000000000000000000000000AE01`. It has no owner, no admin and no upgrade path. Storage: `mapping(address => bytes32) authKey` at slot 0.

Validation rule *[ref for the comparison; node reads the slot]*:

```
k = authKeyHash(tx.scheme, tx.publicKey)
r = KeyRegistry.authKey[tx.from]          # 0x00…00 if never rotated
if r == 0:   require k[12:32] == tx.from
else:        require k == r
require ML-DSA-65.Verify(tx.publicKey, signingMessage, tx.signature, ctx) == true
```

- **Rotation (implemented, `contracts/keyregistry/KeyRegistry.sol`):** `rotate(bytes32 newAuthKeyHash, bytes newPublicKey, bytes proof)`, called by the account itself. `newAuthKeyHash` must equal `authKeyHash(0x01, newPublicKey)`. `proof` is an ML-DSA-65 signature by the *new* key with context `"PALLAS-ROTATE-v1"` over `abi.encode(uint256 chainId, address account, bytes32 newAuthKeyHash, uint256 nonce)`, where `nonce = nonces[account]` (slot 1, incremented by each rotation), checked via the verify precompile (§8). This prevents rotating to a key nobody holds and replaying a proof. Rotating to `0x00…00` or `0xff…ff` is refused. Measured cost: 198,405 gas.
- **Revocation / freeze:** `freeze()` sets `authKey = 0xff…ff` (no key hashes to it) and permanently disables the account. Tested *[ref]*.
- **Recovery:** a plain account whose key is lost **cannot be recovered**. Recovery requires a smart-contract wallet (guardians or timelock) that validates ML-DSA signatures via the precompile and ERC-1271. This is a documented limitation, not a gap to paper over.

## 7. Where validation happens *[node]*

| Stage | Checks |
|---|---|
| Decoding (p2p / RPC) | type byte, canonical RLP, field count/sizes, scheme, pk/sig length |
| Txpool admission | all above + chainId + sender binding (registry read at pending state) + signature + nonce/balance + EIP-3607 (reject if `from` has code) |
| Block execution / import | all of the above again against the parent state. No result cached from the txpool is trusted for consensus. |
| Block validity | a block containing any transaction whose type ≠ `0x50` is invalid (legacy, 2930, 1559, 4844 and 7702 types are all rejected) |

Error codes (reference implementation): `ERR_TX_TYPE, ERR_DECODE, ERR_CHAIN_ID, ERR_NONCE, ERR_FEE, ERR_ADDRESS, ERR_SCHEME, ERR_PUBLIC_KEY, ERR_SIGNATURE_SIZE, ERR_SENDER_BINDING, ERR_SIGNATURE, ERR_ACCESS_LIST`.

## 8. EVM-side PQ support (implemented on the devnet)

- Precompile `MLDSA65_VERIFY` at `0x000000000000000000000000000000000000AE02`: input `pk(1952) || sig(3309) || ctxLen(1) || ctx || msg`, output 32-byte `1`/`0`; malformed input returns `0`. Gas: 4,500 + 6 per 32-byte word of `msg` (provisional, from a benchmark against `ecrecover`; revisit in Phase 4).
- The `ecrecover` precompile (0x01) **remains for bytecode compatibility but is not post-quantum secure**. Contracts that authorise by ECDSA (permit/EIP-2612, many multisigs) inherit that weakness. The docs and explorer must warn about this.

## 9. Gas (provisional, pending benchmarks)

```
intrinsicGas = 21000 + calldataGas(data) + accessListGas
             + PQ_AUTH_BYTE_GAS * (len(publicKey) + len(signature))   # 4 * 5261 = 21,044
             + PQ_VERIFY_GAS                                           # 3,000
```

This puts a simple transfer at ≈45,044 gas. With an initial block gas limit of 8,000,000 that is ≈177 transfers, ≈0.95 MB and ≈11.8 TPS per block. Pricing the auth bytes is what bounds block *size*. Both constants are placeholders until Phase 4 propagation benchmarks.

## 10. Open items

- Public-key-in-state ("register once, then send `authKeyHash` only") would cut ~1.9 KB per transaction but makes decoding stateful. Deferred.
- Tooling: MetaMask, `cast` and Hardhat signers cannot produce type `0x50`. The SDK must provide a signer and node RPC must expose `publicKey`/`signature` in place of `v,r,s`.
- Cross-implementation check against Go `crypto/mldsa` (Phase 2 exit criterion).
