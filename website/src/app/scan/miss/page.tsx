import { notFound } from 'next/navigation';

// Target of failed searches; renders the explorer's not-found page.
export default function SearchMiss() {
  notFound();
}
