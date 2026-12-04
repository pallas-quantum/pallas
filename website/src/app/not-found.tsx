import { Container, LinkButton } from '@/components/ui';

export default function NotFound() {
  return (
    <Container className="grid justify-items-start gap-5 py-28">
      <p className="font-mono text-sm text-aether">404</p>
      <h1 className="font-display text-3xl font-semibold tracking-wide text-starlight sm:text-4xl">This page is not in the ledger</h1>
      <p className="max-w-lg text-mist">The address may be mistyped, or the page may have moved.</p>
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/">Back to home</LinkButton>
        <LinkButton href="/docs" variant="secondary">
          Documentation
        </LinkButton>
      </div>
    </Container>
  );
}
