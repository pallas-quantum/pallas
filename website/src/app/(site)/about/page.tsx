import type { Metadata } from 'next';
import { PageHeader, Section } from '@/components/ui';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'Mission, principles and security philosophy of the Pallas project.',
};

const PRINCIPLES = [
  { title: 'Verifiable over claimed', body: 'Every number on this site comes from a node, a published calculation or a test. Nothing is shown that cannot be checked.' },
  { title: 'Standards, not inventions', body: 'Pallas composes NIST-standardised cryptography and proven consensus. It does not introduce new primitives.' },
  { title: 'Fair issuance', body: 'No premine, sale, team allocation, treasury or admin key. Every coin is mined.' },
  { title: 'Documented decisions', body: 'Protocol choices are recorded with their alternatives and trade-offs, including the ones still open.' },
  { title: 'Honest status', body: 'Features are labelled implemented, specified or planned. Nothing is called live, audited or decentralised without evidence.' },
  { title: 'Long-term maintainability', body: 'Small, documented changes to a maintained client, reproducible builds, and a migration path for cryptography.' },
];

const lead = 'font-display text-[1.75rem] leading-[1.2] text-marble sm:text-[2.1rem]';

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About"
        title="About Pallas"
        intro="An independent, permissionless Layer 1 that authenticates every transaction with post-quantum cryptography."
      />

      <Section label="Overview" id="overview">
        <div className="grid max-w-2xl gap-5 text-mist">
          <p className={lead}>Pallas is a Proof-of-Work, EVM-compatible blockchain with its own genesis, coin, nodes and network.</p>
          <p>
            Its transactions are signed with ML-DSA-65 (NIST FIPS 204) instead of elliptic-curve signatures. The project is in protocol
            research, with a node running on a local devnet.
          </p>
        </div>
      </Section>

      <Section label="Mission and vision" id="mission">
        <dl className="border-y border-rim/45">
          {[
            ['Mission', 'Provide decentralised infrastructure whose accounts do not depend on public-key cryptography that a quantum-capable adversary could break.'],
            ['Vision', 'A chain developers can use like any EVM network, that anyone can mine, and whose security assumptions are written down and open to challenge.'],
          ].map(([k, v]) => (
            <div key={k} className="grid gap-2 border-b border-rim/45 py-6 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-display text-2xl text-starlight">{k}</dt>
              <dd className="max-w-2xl text-mist">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section label="Principles" id="principles">
        <dl className="border-y border-rim/45">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="grid gap-2 border-b border-rim/45 py-5 last:border-0 sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-6">
              <dt className="text-starlight">{p.title}</dt>
              <dd className="max-w-2xl text-mist">{p.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section label="Security philosophy" id="security">
        <div className="grid max-w-2xl gap-5 text-mist">
          <p className={lead}>Pallas uses post-quantum cryptography. It does not claim to be quantum-proof.</p>
          <p>
            ML-DSA is a young standard whose security rests on lattice problems researchers continue to study. Every transaction
            therefore carries an algorithm identifier, and the protocol documents a path to migrate keys, so a weakened algorithm can
            be replaced without abandoning accounts.
          </p>
        </div>
      </Section>

      <Section label="Open source" id="source">
        <div className="grid max-w-2xl gap-4 text-mist">
          <p>
            The specifications, reference implementation, simulations and this website are developed in the open under the Apache-2.0
            licence (proposed). Anyone can reproduce the test vectors and the issuance calculation.
          </p>
          {SITE.githubUrl ? (
            <a href={SITE.githubUrl} className="w-fit text-aether hover:text-marble" rel="noopener noreferrer">
              Official source repository
            </a>
          ) : (
            <p className="text-dusk">The public source repository has not been published yet. Its address will appear here.</p>
          )}
        </div>
      </Section>

      <Section label="Contact" id="contact">
        <div className="grid max-w-2xl gap-4 text-mist">
          {SITE.contactEmail ? (
            <p>
              Email: <span className="select-all font-mono text-starlight">{SITE.contactEmail}</span>
            </p>
          ) : (
            <p>An official contact address has not been published yet.</p>
          )}
          <p>
            Official account on X:{' '}
            <a href={SITE.x.url} className="text-aether hover:text-marble" rel="noopener noreferrer me">
              @{SITE.x.handle}
            </a>
            . Any other account claiming to speak for Pallas is not from this project.
          </p>
          <p className="text-dusk">
            Pallas has no announced team members, partners, investors, audits or exchange listings. Claims of any of these elsewhere are
            not from this project.
          </p>
        </div>
      </Section>
    </>
  );
}
