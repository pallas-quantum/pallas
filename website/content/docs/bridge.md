---
title: Bridge to Elysium
status: planned
summary: Planned one-way bridge from mainnet PAL to $PAL on Elysium. Not live; testnet coins are not eligible.
---

# Bridge to Elysium

> **Planned for mainnet.** The bridge does not exist yet and opens no earlier than the Pallas mainnet launch. Testnet tPAL and devnet PAL are **not eligible**, now or later.

$PAL is a token on Kinetiq's Elysium L2 (chain 99901), contract `0xac0f97f99169a5c3bf332d304f173bd3202dfb20`, launched on Montra. PAL is the native coin of the Pallas chain. They are separate assets. The bridge would let a holder of mainnet PAL exchange it for $PAL on Elysium at a fixed, published rate.

## Design

| | |
|---|---|
| Direction | One way: PAL (Pallas mainnet) → $PAL (Elysium) |
| Eligible | Mainnet PAL only. Never tPAL or devnet PAL. |
| Source of $PAL | A fixed quota of existing $PAL in a published treasury address. The $PAL supply is fixed, so the bridge cannot mint. |
| Rate | Fixed, published before mainnet launch |
| PAL received | Burned: sent to an address no key controls, so it leaves circulation |
| Operator | Custodial. An operator watches Pallas and pays out on Elysium. Users trust the operator. |

### How an exchange works

1. The holder sends PAL on Pallas mainnet to the bridge burn address, with their Elysium address in the transaction data.
2. The operator waits for the confirmation depth below. Proof of Work blocks can be reorganised, so a payout before that point could pay for a transfer that later disappears.
3. The operator sends `amount × rate` $PAL from the treasury to the Elysium address.
4. Both transaction hashes are published, so anyone can check every payout against a burn.

When the quota is used up, the bridge closes. It never pays out more than the treasury holds.

## Safeguards before launch

- **Treasury:** a multisig, not a single server key. The server holds only a hot wallet with a small float, refilled by the multisig.
- **Limits:** a cap per transfer and per day. A burn above the cap waits for manual review.
- **Confirmations:** a fixed depth for each payout, set from testnet reorganisation data.
- **No double payouts:** each burn transaction hash pays out at most once, enforced in storage and checked against the treasury's Elysium history.
- **Audit:** the bridge service is reviewed before it holds any $PAL.
- **Disclosure:** the treasury address, quota, rate and the project's own PAL and $PAL holdings are published before launch.

## Open decisions

These are fixed and announced before mainnet launch, not before:

| Decision | Status |
|---|---|
| Rate (how much $PAL per PAL) | Open |
| Size of the $PAL quota | Open |
| Confirmation depth | Open, set from testnet data |
| Per-transfer and daily caps | Open |
| Reverse direction ($PAL → PAL) | Not planned. Pallas has no premine, so there is no PAL treasury to pay from. |

For reference only: at equal total supply, 1 PAL would correspond to about 59.45 $PAL (1,000,000,000 $PAL ÷ 16,820,000 PAL). A fixed quota means the real rate will be lower or capped. This is arithmetic, not a price or a promise of value.

See [ADR-0011](https://github.com/pallas-quantum/pallas/blob/main/docs/decisions.md) and [Mainnet](/docs/mainnet).
