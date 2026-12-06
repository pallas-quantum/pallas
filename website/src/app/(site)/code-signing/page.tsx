import type { Metadata } from 'next';
import { PageHeader, Section } from '@/components/ui';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Code signing policy',
  description: 'How Pallas desktop wallet releases are built, reviewed and signed, and what data the wallet sends.',
};

const REPO = SITE.githubUrl ?? 'https://github.com/pallas-quantum/pallas';

const ROLES = [
  ['Committers and reviewers', 'Members of the pallas-quantum organisation on GitHub. Changes reach the main branch only from them.'],
  ['Approvers', 'Owners of the pallas-quantum organisation. Every signing request is approved by hand before a release is published.'],
];

const link = 'text-aether hover:text-marble';

export default function CodeSigningPage() {
  return (
    <>
      <PageHeader
        eyebrow="Wallet"
        title="Code signing policy"
        intro="How desktop wallet releases are built and signed, who approves them, and what the wallet sends over the network."
      />

      <Section label="Status" id="status">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            Windows releases are being prepared for signing through the SignPath Foundation programme for open-source projects. Until
            that is approved, the installers are not code-signed: Windows SmartScreen will warn before running them, and each release
            lists SHA-256 checksums on the <a href="/wallet" className={link}>wallet page</a> to check the download against.
          </p>
          <p className="text-starlight">Once approved: free code signing provided by SignPath.io, certificate by SignPath Foundation.</p>
        </div>
      </Section>

      <Section label="What gets signed" id="scope">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            Only the Pallas Wallet desktop application (<span className="font-mono text-starlight">wallet/desktop</span> in the{' '}
            <a href={REPO} className={link} rel="noopener noreferrer">
              source repository
            </a>
            ), licensed under Apache-2.0. Each signed installer is built by GitHub Actions from a tagged commit in that repository; no
            binary built on a personal machine is signed.
          </p>
        </div>
      </Section>

      <Section label="Team roles" id="roles">
        <dl className="border-y border-rim/45">
          {ROLES.map(([k, v]) => (
            <div key={k} className="grid gap-2 border-b border-rim/45 py-5 last:border-0 sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-6">
              <dt className="text-starlight">{k}</dt>
              <dd className="max-w-2xl text-mist">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 max-w-2xl text-sm text-dusk">All team members use multi-factor authentication on GitHub and SignPath.</p>
      </Section>

      <Section label="Privacy" id="privacy">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            The wallet does not collect analytics or telemetry. It connects only to the network endpoints it needs, on pallas.re:
          </p>
          <ul className="grid list-disc gap-2 pl-5">
            <li>the testnet or devnet RPC, to read your address&apos;s balance and nonce and to submit transactions you sign;</li>
            <li>the faucet, with your address, only when you press the faucet button;</li>
            <li>the block explorer, opened in your browser only when you click an explorer link.</li>
          </ul>
          <p>
            Keys and the recovery phrase never leave your computer. The pallas.re server, like any web server, sees the IP address of
            each request. See the network endpoints in the <a href="/docs/testnet" className={link}>testnet documentation</a>.
          </p>
        </div>
      </Section>

      <Section label="Reporting" id="reporting">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            If you find a signed Pallas binary that was not built from this repository, or believe a release was tampered with, open an
            issue in the{' '}
            <a href={`${REPO}/issues`} className={link} rel="noopener noreferrer">
              repository
            </a>
            {SITE.contactEmail ? (
              <>
                {' '}or write to <span className="select-all font-mono text-starlight">{SITE.contactEmail}</span>
              </>
            ) : null}
            .
          </p>
        </div>
      </Section>
    </>
  );
}
