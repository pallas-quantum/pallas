import type { Metadata } from 'next';
import { Card, Container, PageHeader, SectionHeading } from '@/components/ui';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'Mission, principles and security philosophy of the Aetherion project.',
};

const PRINCIPLES = [
  { title: 'Verifiable over claimed', body: 'Every number on this site comes from a node, a published calculation or a test. Nothing is shown that cannot be checked.' },
  { title: 'Standards, not inventions', body: 'Aetherion composes NIST-standardised cryptography and proven consensus. It does not introduce new primitives.' },
  { title: 'Fair issuance', body: 'No premine, sale, team allocation, treasury or admin key. Every coin is mined.' },
  { title: 'Documented decisions', body: 'Protocol choices are recorded with their alternatives and trade-offs, including the ones still open.' },
  { title: 'Honest status', body: 'Features are labelled implemented, specified or planned. Nothing is called live, audited or decentralised without evidence.' },
  { title: 'Long-term maintainability', body: 'Small, documented changes to a maintained client, reproducible builds, and a migration path for cryptography.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About"
        title="About Aetherion"
        intro="An independent, permissionless Layer 1 that authenticates every transaction with post-quantum cryptography."
      />
      <Container className="grid gap-16 py-14">
        <section className="grid gap-6 lg:grid-cols-3">
          <Card className="grid content-start gap-3 lg:col-span-1">
            <h2 className="font-display text-lg tracking-wide text-starlight">Overview</h2>
            <p className="text-sm leading-relaxed text-mist">
              Aetherion is a Proof-of-Work, EVM-compatible blockchain with its own genesis, coin, nodes and network. Its transactions are
              signed with ML-DSA-65 (NIST FIPS 204) instead of elliptic-curve signatures. The project is in its protocol research phase.
            </p>
          </Card>
          <Card className="grid content-start gap-3">
            <h2 className="font-display text-lg tracking-wide text-starlight">Mission</h2>
            <p className="text-sm leading-relaxed text-mist">
              Provide decentralised infrastructure whose accounts do not depend on public-key cryptography that a quantum-capable
              adversary could break.
            </p>
          </Card>
          <Card className="grid content-start gap-3">
            <h2 className="font-display text-lg tracking-wide text-starlight">Vision</h2>
            <p className="text-sm leading-relaxed text-mist">
              A chain that developers can use like any EVM network, that anyone can mine, and whose security assumptions are written
              down and open to challenge.
            </p>
          </Card>
        </section>

        <section className="grid gap-6">
          <SectionHeading eyebrow="Technical principles" title="How the project is run" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="grid content-start gap-2 rounded-xl border border-rim bg-deep/60 p-5">
                <h3 className="font-medium text-starlight">{p.title}</h3>
                <p className="text-sm leading-relaxed text-mist">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="grid content-start gap-3">
            <h2 className="text-lg font-medium text-starlight">Post-quantum security philosophy</h2>
            <p className="text-sm leading-relaxed text-mist">
              Aetherion uses post-quantum cryptography. It does not claim to be quantum-proof. ML-DSA is a young standard, and its
              security rests on lattice problems that researchers continue to study. The protocol therefore carries an algorithm
              identifier in every transaction and a documented path to migrate keys, so a weakened algorithm can be replaced without
              abandoning accounts.
            </p>
          </Card>
          <Card className="grid content-start gap-3">
            <h2 className="text-lg font-medium text-starlight">Open source</h2>
            <p className="text-sm leading-relaxed text-mist">
              The specifications, reference implementation, simulations and this website are developed in the open under the Apache-2.0
              licence (proposed). Anyone can reproduce the test vectors and the issuance calculation.
            </p>
            <p className="text-sm text-mist">
              {SITE.githubUrl ? (
                <a href={SITE.githubUrl} className="text-volt hover:underline" rel="noopener noreferrer">
                  Official source repository
                </a>
              ) : (
                <span className="text-dusk">The public source repository has not been published yet. Its address will appear here.</span>
              )}
            </p>
          </Card>
        </section>

        <section className="grid gap-4">
          <SectionHeading eyebrow="Contact" title="Get in touch" />
          {SITE.contactEmail ? (
            <p className="text-sm text-mist">
              Email: <span className="select-all font-mono text-starlight">{SITE.contactEmail}</span>
            </p>
          ) : (
            <p className="text-sm text-dusk">An official contact address has not been published yet.</p>
          )}
          <p className="text-sm text-dusk">
            Aetherion has no announced team members, partners, investors, audits or exchange listings. Claims of any of these
            elsewhere are not from this project.
          </p>
        </section>
      </Container>
    </>
  );
}
