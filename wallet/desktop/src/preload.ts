// The only bridge between the window and the main process. Each call maps to one
// IPC channel; there is no generic send.

import { contextBridge, ipcRenderer } from 'electron';

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const r = (await ipcRenderer.invoke(channel, ...args)) as Result<T>;
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

contextBridge.exposeInMainWorld('pallas', {
  status: () => call('wallet:status'),
  newSeed: () => call('wallet:newSeed'),
  create: (seedHex: string, password: string) => call('wallet:create', seedHex, password),
  unlock: (password: string) => call('wallet:unlock', password),
  lock: () => call('wallet:lock'),
  revealSeed: (password: string) => call('wallet:revealSeed', password),
  remove: () => call('wallet:remove'),
  chainInfo: () => call('chain:info'),
  send: (to: string, valueWei: string) => call('tx:send', to, valueWei),
  receipt: (hash: string) => call('tx:receipt', hash),
  faucet: () => call('faucet:request'),
  copy: (text: string) => call('clipboard:write', text),
  openSite: (path: string) => call('open:site', path),
  openExplorer: (kind: 'tx' | 'address', id: string) => call('open:explorer', kind, id),
  elyInfo: () => call('ely:info'),
  elySend: (asset: 'PAL' | 'HYPE', to: string, amountWei: string) => call('ely:send', asset, to, amountWei),
  elyReceipt: (hash: string) => call('ely:receipt', hash),
  elyExportKey: (password: string) => call('ely:exportKey', password),
  openElysium: (kind: 'tx' | 'address', id: string) => call('open:elysium', kind, id),
  networks: () => call('net:list'),
  setNetwork: (key: string) => call('net:set', key),
  onLocked: (fn: () => void) => {
    ipcRenderer.on('wallet:locked', () => fn());
  },
});
