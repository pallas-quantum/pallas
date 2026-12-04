---
title: Account Model
status: specified
summary: Addresses, authentication keys, rotation, revocation and recovery.
---

# Account Model

## Addresses

Addresses stay 20 bytes so that Solidity, the ABI and EVM tooling work unchanged.

```
authKeyHash = keccak256("AETHERION-AUTHKEY-v1" || 0x01 || publicKey)
address     = last 20 bytes of authKeyHash
```

## KeyRegistry

An ownerless system contract deployed in genesis at `0x000000000000000000000000000000000000AE01` stores one value per account: the hash of its current key. It has no admin, no owner and no upgrade function.

| Registry value for `from` | Accepted key |
|---|---|
| Zero (never rotated) | The key whose hash derives `from` |
| A key hash | Only the key with that hash |
| `0xff…ff` | None. The account is frozen permanently. |

## Rotation (planned)

An account calls `rotate` with the new key's hash and a proof signed by the **new** key. The proof stops an account from rotating to a key nobody holds. The address, balance and contract permissions stay the same.

## Revocation

Rotating to a fresh key revokes the old one immediately. Setting the value to `0xff…ff` freezes the account.

## Recovery

A plain account whose key is lost **cannot be recovered**. Recovery (guardians, time locks) requires a smart-contract wallet that verifies ML-DSA signatures through the planned precompile at `0x…AE02` and supports ERC-1271.

## Contracts at a sender address

Following EIP-3607, a transaction whose `from` address holds contract code is rejected.
