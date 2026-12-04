// Formatting helpers. Pure functions; safe on server and client.

const WEI_PER_AET = 10n ** 18n;

export function hexToBigInt(hex: unknown): bigint | null {
  if (typeof hex !== 'string' || !/^0x[0-9a-fA-F]*$/.test(hex)) return null;
  return hex === '0x' ? 0n : BigInt(hex);
}

export function hexToNumber(hex: unknown): number | null {
  const value = hexToBigInt(hex);
  return value === null || value > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(value);
}

export function formatInt(value: bigint | number): string {
  return value.toLocaleString('en-US');
}

// Exact decimal formatting of wei, trimmed to `maxDecimals` (truncated, never rounded up).
export function formatAet(wei: bigint, maxDecimals = 6): string {
  const negative = wei < 0n;
  const abs = negative ? -wei : wei;
  const whole = abs / WEI_PER_AET;
  const frac = (abs % WEI_PER_AET).toString().padStart(18, '0').slice(0, maxDecimals).replace(/0+$/, '');
  return `${negative ? '-' : ''}${formatInt(whole)}${frac ? '.' + frac : ''}`;
}

export function formatHashrate(hashesPerSecond: number): string {
  const units = ['H/s', 'kH/s', 'MH/s', 'GH/s', 'TH/s', 'PH/s', 'EH/s'];
  let value = hashesPerSecond;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[unit]}`;
}

export function formatDifficulty(value: bigint): string {
  const n = Number(value);
  if (n < 1e6) return formatInt(value);
  const units = ['', 'K', 'M', 'G', 'T', 'P', 'E'];
  let v = n;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i += 1;
  }
  return `${v.toFixed(2)} ${units[i]}`;
}

export function shortHash(hash: string, head = 10, tail = 8): string {
  return hash.length <= head + tail + 1 ? hash : `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function timeAgo(unixSeconds: number, now = Date.now() / 1000): string {
  const delta = Math.max(0, Math.round(now - unixSeconds));
  if (delta < 60) return `${delta}s ago`;
  if (delta < 3600) return `${Math.floor(delta / 60)}m ago`;
  if (delta < 86400) return `${Math.floor(delta / 3600)}h ago`;
  return `${Math.floor(delta / 86400)}d ago`;
}

export function formatUtc(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
}
