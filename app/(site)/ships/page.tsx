import type { Metadata } from 'next';
import { getCardCatalog } from '@/lib/cards/catalog';
import { shipEntries, shipFacets } from '@/lib/cards/entries';
import { BrowseGrid } from '@/components/wiki/BrowseGrid';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';

export const revalidate = false;

export const metadata: Metadata = {
  title: 'Ships',
  description: 'Compare Star Wars: Armada ships by faction, size and point cost. Check armament, navigation charts and upgrade slots.',
  alternates: { canonical: '/ships' },
};

export default async function ShipsPage() {
  const entries = shipEntries(await getCardCatalog());
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Ships" description="Filter by faction or size. Select a ship to see its armament, navigation chart and upgrade slots." />
      <BrowseGrid entries={entries} facets={shipFacets(entries)} groupBy="faction" noun={{ one: 'ship', many: 'ships' }} layout="ship" />
    </div>
  );
}
