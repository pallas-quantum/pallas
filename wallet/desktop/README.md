# Pallas Wallet (desktop)

Electron wallet for the public Pallas testnet (chain 382910) and devnet (chain
3829100), switchable in the title bar. Windows is the first target; the same
code builds for Linux and macOS.

- **Keys:** ML-DSA-65, derived from a 64-byte recovery seed (`PALLAS-KDF-v1`, index 0).
- **Storage:** the seed is encrypted with your password (scrypt N=2^17, r=8, p=1 and
  AES-256-GCM) in `%APPDATA%\Pallas Wallet\keystore.json`. Nothing leaves the computer.
- **Signing:** done in the main process with the same code as the website
  (`website/src/lib/pqtx.ts`). The window is sandboxed, has no Node access and
  never holds the secret key. It auto-locks after 10 minutes idle.
- **Network:** RPC and faucet go through `https://pallas.re/api/testnet/*` or
  `https://pallas.re/api/devnet/*`, depending on the network chosen (saved in
  `settings.json`, testnet by default). The wallet refuses to sign if the node
  reports a chain ID other than the selected network's, or if the network is
  switched while a transaction is being prepared.

Testnet and devnet only. tPAL and devnet PAL have no value, and this code has not
been audited.

## Build

```sh
npm ci
npm test            # keystore round trip + the pqtx-v1 signing vector
npm start           # run from source
npm run dist:win    # release/pallas-wallet-<v>-windows-x64-{setup,portable}.exe
npm run dist:linux  # AppImage and .deb (build on Linux)
```

`PALLAS_SITE=http://localhost:3000 npm start` points a source build at a local site.
Releases are built by `.github/workflows/wallet-windows.yml` from a `wallet-v*`
tag. They are not code-signed yet, so Windows SmartScreen warns on first launch;
see https://pallas.re/code-signing.
