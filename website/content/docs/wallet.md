---
title: Wallet
status: planned
summary: How Aetherion wallets will store keys and sign transactions.
---

# Wallet

> **Planned.** No Aetherion wallet has been released. The web wallet is planned for the public testnet.

## Security model

- Keys are generated and kept **on your device**. They are never sent to the website, an RPC provider or any server.
- The keystore is encrypted with a key derived from your password.
- The recovery phrase (planned: 24 words, BIP-39) restores every account key through the derivation in [ML-DSA-65](/docs/ml-dsa-65).

## What is different from an Ethereum wallet

- **Larger keys and signatures.** A public key is 1,952 bytes and a signature is 3,309 bytes. Transactions are about 5.3 KB.
- **MetaMask cannot sign Aetherion transactions.** It only produces ECDSA signatures. Use an Aetherion wallet or the SDK.
- **Key rotation.** You can replace an account's key without changing its address. This is useful after a suspected compromise.
- **No recovery for lost keys** on plain accounts. Keep the recovery phrase offline, or use a smart-contract wallet with recovery.

## Verifying downloads

Every released wallet will list its version, release date and SHA-256 checksum on the [Wallet](/wallet) page. Compare the checksum before installing anything.
