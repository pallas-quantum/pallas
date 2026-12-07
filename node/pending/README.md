# Pending node changes

Patches that are written but not part of the running networks.

`0008-base-fee-split.patch`: the miner receives 30% of the base fee and the rest
is burned (ADR-0003). The testnet and devnet launched without it, so applying it
as it is would make a node reject both chains at their first block with a
transaction. Before release it must activate at a fork block set per network,
announced in advance. Licence: as for `../patches` (LGPL-3.0 / GPL-3.0).
