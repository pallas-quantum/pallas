import Link from 'next/link';
import { SearchBar } from '@/components/scan/ui';

export default function ScanNotFound() {
  return (
    <div className="grid max-w-2xl gap-5 py-10">
      <p className="font-mono text-sm text-dusk">Not found</p>
      <h1 className="font-display text-3xl text-marble">Nothing on this network matches that</h1>
      <p className="text-mist">
        Check the block number, transaction hash (64 hex characters) or address (40 hex characters). A transaction sent a moment ago appears once it
        is mined, usually within 15 seconds.
      </p>
      <SearchBar big />
      <Link href="/" className="w-fit text-sm text-volt hover:text-marble">
        Back to the explorer
      </Link>
    </div>
  );
}
