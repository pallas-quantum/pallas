import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CodeBlock } from '@/components/CodeBlock';
import { PqPlayground } from '@/components/PqPlayground';
import { Card, Container, PageHeader, Pill, SectionHeading } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Developers',
  description: 'Build on Aetherion: RPC, Solidity, the TypeScript SDK and post-quantum transaction signing.',
};

const SECTIONS = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'full-node', label: 'Run a full node' },
  { id: 'rpc', label: 'Connect to RPC' },
  { id: 'contracts', label: 'Deploy smart contracts' },
  { id: 'solidity', label: 'Solidity development' },
  { id: 'sdk', label: 'TypeScript SDK' },
  { id: 'signing', label: 'Transaction signing' },
  { id: 'playground', label: 'PQ authentication' },
  { id: 'api', label: 'API reference' },
];

const REFERENCE_TESTS = `git clone <aetherion repository>
cd aetherion/reference/pq-tx
npm ci
npm test        # 39 tests, incl. 40 NIST ACVP vectors`;

const RPC_EXAMPLE = `curl -s -X POST "$AETHERION_TESTNET_RPC" \\
  -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_getBlockByNumber","params":["latest",false]}'`;

const NODE_EXAMPLE = `# Planned interface. Binaries are not released yet.
aetherion init --network testnet --datadir ~/.aetherion
aetherion --network testnet --http --http.addr 127.0.0.1 --http.api eth,net,web3`;

const SOLIDITY_EXAMPLE = `// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.28;

// Standard Solidity works unchanged. msg.sender is the 20-byte Aetherion
// address of the ML-DSA-65-authenticated sender.
contract Guestbook {
    event Signed(address indexed who, string note);

    function sign(string calldata note) external {
        emit Signed(msg.sender, note);
    }
}`;

const DEPLOY_EXAMPLE = `# Compiling works with standard tooling today:
forge build

# Deploying needs an Aetherion signer, because Foundry and Hardhat only
# produce ECDSA transactions. Planned: the SDK and a Foundry/Hardhat plugin.`;

const SDK_EXAMPLE = `import { createClient, deriveAccount } from '@aetherion/sdk';

const client = createClient({ rpcUrl: process.env.AETHERION_TESTNET_RPC });
const account = deriveAccount(mnemonic, 0);       // ML-DSA-65 key, derived locally

const hash = await client.sendTransaction({
  account,
  to: '0x00000000000000000000000000000000000a0e01',
  value: 1_500_000_000_000_000_000n,              // 1.5 tAET
});
const receipt = await client.waitForReceipt(hash);`;

const SIGNING_EXAMPLE = `import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';

// signingMessage = 0x50 || rlp([chainId, nonce, maxPriorityFeePerGas, maxFeePerGas,
//                               gasLimit, to, value, data, accessList, from, scheme, publicKey])
const context = new TextEncoder().encode('AETHERION-TX-v1');
const signature = ml_dsa65.sign(signingMessage, secretKey, { context });   // 3,309 bytes
const ok = ml_dsa65.verify(signature, signingMessage, publicKey, { context });`;

export default function DevelopersPage() {
  return (
    <>
      <PageHeader
        eyebrow="Developers"
        title="Build on Aetherion"
        intro="An EVM chain where every transaction carries a post-quantum signature. Your Solidity stays the same; how you sign changes."
      />
      <Container className="grid gap-12 py-14 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-24 grid gap-1 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-md px-3 py-1.5 text-mist hover:bg-shelf hover:text-starlight">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-16">
          <section id="getting-started" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="Getting started" title="What exists today" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="grid content-start gap-2">
                <Pill tone="ok" className="w-fit">Available</Pill>
                <p className="text-sm text-mist">Protocol specs, the reference transaction codec and its test vectors.</p>
              </Card>
              <Card className="grid content-start gap-2">
                <Pill tone="info" className="w-fit">Phase 2</Pill>
                <p className="text-sm text-mist">Node, local devnet, KeyRegistry and the ML-DSA verify precompile.</p>
              </Card>
              <Card className="grid content-start gap-2">
                <Pill className="w-fit">Phase 3</Pill>
                <p className="text-sm text-mist">Public testnet RPC, SDK, wallet, faucet and explorer API.</p>
              </Card>
            </div>
            <CodeBlock language="bash" title="Run the reference test suite" code={REFERENCE_TESTS} status="works-today" />
          </section>

          <section id="full-node" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="Run a full node" title="Node software" intro="The node is in development. The commands below show the planned interface." />
            <CodeBlock language="bash" title="Planned node commands" code={NODE_EXAMPLE} status="planned" />
            <Link href="/docs/node-setup" className="inline-flex items-center gap-1 text-sm text-volt hover:underline">
              Node setup guide <ArrowRight size={14} />
            </Link>
          </section>

          <section id="rpc" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="Connect to RPC" title="Standard Ethereum JSON-RPC" intro="Aetherion nodes serve the eth_, net_ and web3_ namespaces. Transactions expose publicKey and signature instead of v, r, s." />
            <CodeBlock language="bash" title="Read the latest block" code={RPC_EXAMPLE} />
          </section>

          <section id="contracts" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="Deploy smart contracts" title="Compile as usual, sign with Aetherion" />
            <CodeBlock language="bash" title="Build and deploy" code={DEPLOY_EXAMPLE} />
          </section>

          <section id="solidity" className="grid scroll-mt-24 gap-5">
            <SectionHeading
              eyebrow="Solidity development"
              title="Write contracts for a post-quantum chain"
              intro={
                <p>
                  Prefer <code className="font-mono text-ion">msg.sender</code> checks to off-chain ECDSA signatures. Contracts that rely on{' '}
                  <code className="font-mono text-ion">ecrecover</code> (permits, ECDSA multisigs) are not protected by Aetherion's post-quantum
                  transaction signatures.
                </p>
              }
            />
            <CodeBlock language="solidity" title="Guestbook.sol" code={SOLIDITY_EXAMPLE} />
          </section>

          <section id="sdk" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="TypeScript SDK" title="@aetherion/sdk" intro="The SDK is planned for the public testnet. This is its intended shape." />
            <CodeBlock language="typescript" title="Send a transfer" code={SDK_EXAMPLE} status="planned" />
          </section>

          <section id="signing" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="Transaction signing" title="Type 0x50 in three lines" />
            <CodeBlock language="typescript" title="Sign and verify with ML-DSA-65" code={SIGNING_EXAMPLE} status="works-today" />
            <Link href="/docs/transactions" className="inline-flex items-center gap-1 text-sm text-volt hover:underline">
              Full transaction format <ArrowRight size={14} />
            </Link>
          </section>

          <section id="playground" className="grid scroll-mt-24 gap-5">
            <SectionHeading
              eyebrow="Post-quantum authentication"
              title="Signing playground"
              intro="Generate a key, sign a type-0x50 transaction and try to break it. Everything runs in your browser. On load, the playground reproduces the published pqtx-v1 test vector to prove it runs the protocol's rules."
            />
            <PqPlayground />
          </section>

          <section id="api" className="grid scroll-mt-24 gap-5">
            <SectionHeading eyebrow="API reference" title="Website API" intro="This site exposes read-only JSON endpoints backed by node RPC." />
            <Card className="grid gap-3 font-mono text-sm">
              <p>
                <span className="text-ok">GET</span> <span className="text-starlight">/api/health</span>
                <span className="block font-sans text-xs text-dusk">Service health and which networks are configured.</span>
              </p>
              <p>
                <span className="text-ok">GET</span> <span className="text-starlight">/api/network/mainnet</span> ·{' '}
                <span className="text-starlight">/api/network/testnet</span>
                <span className="block font-sans text-xs text-dusk">Network snapshot: state, height, difficulty, recent blocks and transactions.</span>
              </p>
            </Card>
            <Link href="/docs/rpc" className="inline-flex items-center gap-1 text-sm text-volt hover:underline">
              Node RPC reference <ArrowRight size={14} />
            </Link>
          </section>
        </div>
      </Container>
    </>
  );
}
