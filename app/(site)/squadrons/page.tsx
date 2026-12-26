import type { Metadata } from 'next';
import { getCardCatalog } from '@/lib/cards/catalog';
import { squadronEntries, squadronFacets } from '@/lib/cards/entries';
import { BrowseGrid } from '@/components/wiki/BrowseGrid';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';

export const revalidate = false;

export const metadata: Metadata = {
  title: 'Squadrons',
  description: 'Find Star Wars: Armada aces and generic squadrons by faction or keyword. Check point costs, abilities and rulings.',
  alternates: { canonical: '/squadrons' },
};

export default async function SquadronsPage() {
  const entries = squadronEntries(await getCardCatalog());
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Squadrons" description="Filter aces and generic squadrons by faction or keyword, such as Bomber or Escort." />
      <BrowseGrid entries={entries} facets={squadronFacets(entries)} groupBy="faction" noun={{ one: 'squadron', many: 'squadrons' }} layout="poker" />
    </div>
  );
}
