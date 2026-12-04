// Explorer queries, answered directly from the node's JSON-RPC.
// Aetherion type-0x50 transactions carry `publicKey`/`signature` in place of
// ECDSA v/r/s; both are shown when the node returns them.

import { networkConfig, type NetworkKey } from './config';
import { hexToBigInt, hexToNumber } from './format';
import { RpcError, rpcBatch, rpcCall } from './rpc';

export type ExplorerResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'not-found' }
  | { status: 'not-launched' }
  | { status: 'error'; message: string };

export type BlockDetail = {
  number: number;
  hash: string;
  parentHash: string;
  timestamp: number;
  miner: string;
  difficulty: bigint;
  totalDifficulty: bigint | null;
  gasUsed: bigint;
  gasLimit: bigint;
  baseFeePerGas: bigint | null;
  size: number | null;
  nonce: string;
  extraData: string;
  transactions: string[];
};

export type TxDetail = {
  hash: string;
  type: string;
  blockNumber: number | null;
  blockHash: string | null;
  from: string;
  to: string | null;
  value: bigint;
  nonce: number | null;
  gas: bigint;
  maxFeePerGas: bigint | null;
  maxPriorityFeePerGas: bigint | null;
  input: string;
  publicKeyBytes: number | null;
  signatureBytes: number | null;
  receipt: {
    status: 'success' | 'reverted' | 'unknown';
    gasUsed: bigint;
    effectiveGasPrice: bigint | null;
    contractAddress: string | null;
    logCount: number;
  } | null;
};

export type AddressDetail = {
  address: string;
  balance: bigint;
  nonce: number;
  isContract: boolean;
  codeBytes: number;
};

async function withNode<T>(network: NetworkKey, run: (url: string) => Promise<ExplorerResult<T>>): Promise<ExplorerResult<T>> {
  const config = networkConfig(network);
  if (!config.rpcUrl) return { status: 'not-launched' };
  try {
    const chainId = hexToNumber(await rpcCall(config.rpcUrl, 'eth_chainId'));
    if (chainId !== config.chainId) {
      return { status: 'error', message: `The configured node reports chain ID ${chainId}, expected ${config.chainId}.` };
    }
    return await run(config.rpcUrl);
  } catch (err) {
    if (err instanceof RpcError) return { status: 'error', message: err.message };
    console.error('[explorer] query failed', err);
    return { status: 'error', message: 'Unexpected error while reading the node.' };
  }
}

const hexBytes = (value: unknown): number | null =>
  typeof value === 'string' && value.startsWith('0x') ? (value.length - 2) / 2 : null;

function parseBlock(raw: Record<string, unknown>): BlockDetail {
  return {
    number: hexToNumber(raw.number) ?? 0,
    hash: String(raw.hash),
    parentHash: String(raw.parentHash),
    timestamp: hexToNumber(raw.timestamp) ?? 0,
    miner: String(raw.miner ?? ''),
    difficulty: hexToBigInt(raw.difficulty) ?? 0n,
    totalDifficulty: hexToBigInt(raw.totalDifficulty),
    gasUsed: hexToBigInt(raw.gasUsed) ?? 0n,
    gasLimit: hexToBigInt(raw.gasLimit) ?? 0n,
    baseFeePerGas: hexToBigInt(raw.baseFeePerGas),
    size: hexToNumber(raw.size),
    nonce: String(raw.nonce ?? ''),
    extraData: String(raw.extraData ?? '0x'),
    transactions: Array.isArray(raw.transactions) ? raw.transactions.filter((t): t is string => typeof t === 'string') : [],
  };
}

export function getBlock(network: NetworkKey, id: string): Promise<ExplorerResult<BlockDetail>> {
  return withNode<BlockDetail>(network, async (url) => {
    const isHash = /^0x[0-9a-f]{64}$/i.test(id);
    if (!isHash && !/^\d+$/.test(id)) return { status: 'not-found' };
    const raw = isHash
      ? await rpcCall<Record<string, unknown> | null>(url, 'eth_getBlockByHash', [id, false])
      : await rpcCall<Record<string, unknown> | null>(url, 'eth_getBlockByNumber', ['0x' + BigInt(id).toString(16), false]);
    return raw ? { status: 'ok', data: parseBlock(raw) } : { status: 'not-found' };
  });
}

export function getTransaction(network: NetworkKey, hash: string): Promise<ExplorerResult<TxDetail>> {
  return withNode<TxDetail>(network, async (url) => {
    if (!/^0x[0-9a-f]{64}$/i.test(hash)) return { status: 'not-found' };
    const [rawTx, rawReceipt] = (await rpcBatch(url, [
      { method: 'eth_getTransactionByHash', params: [hash] },
      { method: 'eth_getTransactionReceipt', params: [hash] },
    ])) as [Record<string, unknown> | null, Record<string, unknown> | null];
    if (!rawTx) return { status: 'not-found' };
    const receipt = rawReceipt
      ? {
          status: rawReceipt.status === '0x1' ? ('success' as const) : rawReceipt.status === '0x0' ? ('reverted' as const) : ('unknown' as const),
          gasUsed: hexToBigInt(rawReceipt.gasUsed) ?? 0n,
          effectiveGasPrice: hexToBigInt(rawReceipt.effectiveGasPrice),
          contractAddress: typeof rawReceipt.contractAddress === 'string' ? rawReceipt.contractAddress : null,
          logCount: Array.isArray(rawReceipt.logs) ? rawReceipt.logs.length : 0,
        }
      : null;
    return {
      status: 'ok',
      data: {
        hash: String(rawTx.hash),
        type: String(rawTx.type ?? ''),
        blockNumber: hexToNumber(rawTx.blockNumber),
        blockHash: typeof rawTx.blockHash === 'string' ? rawTx.blockHash : null,
        from: String(rawTx.from ?? ''),
        to: typeof rawTx.to === 'string' ? rawTx.to : null,
        value: hexToBigInt(rawTx.value) ?? 0n,
        nonce: hexToNumber(rawTx.nonce),
        gas: hexToBigInt(rawTx.gas) ?? 0n,
        maxFeePerGas: hexToBigInt(rawTx.maxFeePerGas),
        maxPriorityFeePerGas: hexToBigInt(rawTx.maxPriorityFeePerGas),
        input: String(rawTx.input ?? '0x'),
        publicKeyBytes: hexBytes(rawTx.publicKey),
        signatureBytes: hexBytes(rawTx.signature),
        receipt,
      },
    };
  });
}

export function getAddress(network: NetworkKey, address: string): Promise<ExplorerResult<AddressDetail>> {
  return withNode<AddressDetail>(network, async (url) => {
    if (!/^0x[0-9a-f]{40}$/i.test(address)) return { status: 'not-found' };
    const [balance, nonce, code] = await rpcBatch(url, [
      { method: 'eth_getBalance', params: [address, 'latest'] },
      { method: 'eth_getTransactionCount', params: [address, 'latest'] },
      { method: 'eth_getCode', params: [address, 'latest'] },
    ]);
    const codeBytes = hexBytes(code) ?? 0;
    return {
      status: 'ok',
      data: {
        address: address.toLowerCase(),
        balance: hexToBigInt(balance) ?? 0n,
        nonce: hexToNumber(nonce) ?? 0,
        isContract: codeBytes > 0,
        codeBytes,
      },
    };
  });
}

// A 32-byte hash may be a transaction or a block; transactions are tried first.
export async function resolveHash(network: NetworkKey, hash: string): Promise<'tx' | 'block' | null> {
  const tx = await getTransaction(network, hash);
  if (tx.status === 'ok') return 'tx';
  const block = await getBlock(network, hash);
  return block.status === 'ok' ? 'block' : null;
}
