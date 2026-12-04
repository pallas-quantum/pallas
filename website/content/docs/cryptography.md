---
title: Cryptography
status: specified
summary: The primitives Aetherion uses and how they are chosen.
---

# Cryptography

| Purpose | Primitive | Standard |
|---|---|---|
| Transaction signatures | ML-DSA-65 | NIST FIPS 204 |
| Hashing (EVM, addresses, tx hash) | Keccak-256 | Ethereum Keccak |
| Wallet key derivation | HKDF-SHA256 | RFC 5869 |
| Proof of Work | Ethash | Ethereum |

## Rules

1. **No invented primitives.** Aetherion only composes standardised algorithms.
2. **Established implementations.** The node will use Go's standard library `crypto/mldsa`. The reference implementation and this website use `@noble/post-quantum`.
3. **Known-answer tests.** Implementations must pass NIST ACVP vectors. The reference implementation passes 25 ML-DSA-65 key-generation and 15 signature-verification vectors.
4. **Domain separation.** Signatures carry an Aetherion context string, and every derived value carries a versioned label.

## Algorithm agility

Each transaction carries a `scheme` byte. Only `0x01` (ML-DSA-65) is valid today. Adding ML-DSA-87 or SLH-DSA later would need a documented security reason and a hard fork. Multiple algorithms are not enabled "just in case".

## Not post-quantum

The EVM's `ecrecover` precompile remains for compatibility. Contracts that authorise actions with ECDSA signatures (for example EIP-2612 permits) are **not** protected by Aetherion's post-quantum transaction signatures.
