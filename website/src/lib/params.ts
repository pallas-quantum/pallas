import { DEFAULT_NETWORK, isNetworkKey, type NetworkKey } from './config';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function networkFromParams(searchParams: SearchParams, fallback: NetworkKey = DEFAULT_NETWORK): Promise<NetworkKey> {
  const value = (await searchParams).net;
  const net = Array.isArray(value) ? value[0] : value;
  return isNetworkKey(net) ? net : fallback;
}
