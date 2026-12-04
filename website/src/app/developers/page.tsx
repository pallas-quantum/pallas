import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CodeBlock } from '@/components/CodeBlock';
import { PqPlayground } from '@/components/PqPlayground';
import { PageHeader, Pill, Section } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Developers',
  description: 'Build on Pallas: RPC, Solidity, the TypeScript SDK and post-quantum transaction signing.',
};

const REFERENCE_TESTS = `git clone <pallas repository>
cd pallas/reference/pq-tx
npm ci
npm test        # 39 tests, incl. 40 NIST ACVP vectors`;

const RPC_EXAMPLE = `curl -s -X POST "$PALLAS_TESTNET_RPC" \\
  -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_getBlockByNumber","params":["latest",false]}'`;

const NODE_EXAMPLE = `# Planned interface. Binaries are not released yet.
pallas init --network testnet --datadir ~/.pallas
pallas --network testnet --http --http.addr 127.0.0.1 --http.api eth,net,web3`;

const SOLIDITY_EXAMPLE = `// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.28;

// Standard Solidity works unchanged. msg.sender is the 20-byte Pallas
// address of the ML-DSA-65-authenticated sender.
contract Guestbook {
    event Signed(address indexed who, string note);

    function sign(string calldata note) external {
        emit Signed(msg.sender, note);
    }
}`;

const DEPLOY_EXAMPLE = `# Compiling works with standard tooling today:
forge build

# Deploying needs a Pallas signer, because Foundry and Hardhat only
# produce ECDSA transactions. Planned: the SDK and a Foundry/Hardhat plugin.`;

const SDK_EXAMPLE = `import { createClient, deriveAccount } from '@pallas/sdk';

const client = createClient({ rpcUrl: process.env.PALLAS_TESTNET_RPC });
const account = deriveAccount(mnemonic, 0);       // ML-DSA-65 key, derived locally

const hash = await client.sendTransaction({
  account,
  to: '0x00000000000000000000000000000000000a0e01',
  value: 1_500_000_000_000_000_000n,              // 1.5 tPAL
});
const receipt = await client.waitForReceipt(hash);`;

const SIGNING_EXAMPLE = `import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';

// signingMessage = 0x50 || rlp([chainId, nonce, maxPriorityFeePerGas, maxFeePerGas,
//                               gasLimit, to, value, data, accessList, from, scheme, publicKey])
const context = new TextEncoder().encode('PALLAS-TX-v1');
const signature = ml_dsa65.sign(signingMessage, secretKey, { context });   // 3,309 bytes
const ok = ml_dsa65.verify(signature, signingMessage, publicKey, { context });`;

const link = 'inline-flex w-fit items-center gap-1.5 text-sm text-aether hover:text-marble';
const intro = 'max-w-2xl text-mist';

export default function DevelopersPage() {
  return (
    <>
      <PageHeader
        eyebrow="Developers"
        title="Build on Pallas"
        intro="An EVM chain where every transaction carries a post-quantum signature. Your Solidity stays the same; how you sign changes."
        image={{ name: 'hero-shattered', focus: 'object-[55%_35%]', variant: 'framed', caption: 'The fragments' }}
      />

      <Section label="What exists today" id="getting-started">
        <div className="grid gap-8">
          <dl className="border-y border-rim/45">
            {[
              { tone: 'ok' as const, k: 'Available', v: 'Protocol specs, the reference transaction codec and its test vectors' },
              { tone: 'aether' as const, k: 'Phase 2', v: 'Node, local devnet, KeyRegistry and the ML-DSA verify precompile' },
              { tone: 'neutral' as const, k: 'Phase 3', v: 'Public testnet RPC, SDK, wallet, faucet and explorer API' },
            ].map((r) => (
              <div key={r.k} className="grid gap-1 border-b border-rim/45 py-4 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                <dt>
                  <Pill tone={r.tone}>{r.k}</Pill>
                </dt>
                <dd className="text-mist">{r.v}</dd>
              </div>
            ))}
          </dl>
          <CodeBlock language="bash" title="Run the reference test suite" code={REFERENCE_TESTS} status="works-today" />
        </div>
      </Section>

      <Section label="Run a full node" id="full-node">
        <div className="grid gap-6">
          <p className={intro}>The node is in development. The commands below show the planned interface.</p>
          <CodeBlock language="bash" title="Planned node commands" code={NODE_EXAMPLE} status="planned" />
          <Link href="/docs/node-setup" className={link}>
            Node setup guide <ArrowRight size={14} />
          </Link>
        </div>
      </Section>

      <Section label="Connect to RPC" id="rpc">
        <div className="grid gap-6">
          <p className={intro}>
            Pallas nodes serve the standard eth_, net_ and web3_ namespaces. Transactions expose publicKey and signature instead of v, r,
            s.
          </p>
          <CodeBlock language="bash" title="Read the latest block" code={RPC_EXAMPLE} />
        </div>
      </Section>

      <Section label="Deploy contracts" id="contracts">
        <div className="grid gap-6">
          <p className={intro}>Compile with standard tooling. Deploying needs a Pallas signer, because Foundry and Hardhat only produce ECDSA transactions.</p>
          <CodeBlock language="bash" title="Build and deploy" code={DEPLOY_EXAMPLE} />
        </div>
      </Section>

      <Section label="Solidity" id="solidity">
        <div className="grid gap-6">
          <p className={intro}>
            Prefer <code className="font-mono text-sm text-starlight">msg.sender</code> checks to off-chain ECDSA signatures. Contracts
            that rely on <code className="font-mono text-sm text-starlight">ecrecover</code> (permits, ECDSA multisigs) are not protected
            by Pallas’s post-quantum transaction signatures.
          </p>
          <CodeBlock language="solidity" title="Guestbook.sol" code={SOLIDITY_EXAMPLE} />
        </div>
      </Section>

      <Section label="TypeScript SDK" id="sdk">
        <div className="grid gap-6">
          <p className={intro}>@pallas/sdk is planned for the public testnet. This is its intended shape.</p>
          <CodeBlock language="typescript" title="Send a transfer" code={SDK_EXAMPLE} status="planned" />
        </div>
      </Section>

      <Section label="Transaction signing" id="signing">
        <div className="grid gap-6">
          <p className={intro}>A type-0x50 transaction is signed with ML-DSA-65 over its full encoding, with the context string PALLAS-TX-v1.</p>
          <CodeBlock language="typescript" title="Sign and verify with ML-DSA-65" code={SIGNING_EXAMPLE} status="works-today" />
          <Link href="/docs/transactions" className={link}>
            Full transaction format <ArrowRight size={14} />
          </Link>
        </div>
      </Section>

      <Section label="Signing playground" id="playground">
        <div className="grid gap-6">
          <p className={intro}>
            Generate a key, sign a type-0x50 transaction and try to break it. Everything runs in your browser. On load, the playground
            reproduces the published pqtx-v1 test vector to show it runs the protocol’s rules.
          </p>
          <PqPlayground />
        </div>
      </Section>

      <Section label="Website API" id="api">
        <div className="grid gap-6">
          <dl className="border-y border-rim/45">
            {[
              { k: 'GET /api/health', v: 'Service health and which networks are configured' },
              { k: 'GET /api/network/mainnet', v: 'Network snapshot: state, height, difficulty, recent blocks and transactions' },
              { k: 'GET /api/network/testnet', v: 'The same for the testnet' },
            ].map((r) => (
              <div key={r.k} className="grid gap-1 border-b border-rim/45 py-4 last:border-0 sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-6">
                <dt className="font-mono text-sm text-starlight">{r.k}</dt>
                <dd className="text-sm text-mist">{r.v}</dd>
              </div>
            ))}
          </dl>
          <Link href="/docs/rpc" className={link}>
            Node RPC reference <ArrowRight size={14} />
          </Link>
        </div>
      </Section>
    </>
  );
}
