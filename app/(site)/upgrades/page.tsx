import type { Metadata } from 'next';
import { getCardCatalog } from '@/lib/cards/catalog';
import { upgradeEntries, upgradeFacets } from '@/lib/cards/entries';
import { BrowseGrid } from '@/components/wiki/BrowseGrid';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';

export const revalidate = false;

export const metadata: Metadata = {
  title: 'Upgrades',
  description: 'Find Star Wars: Armada upgrades by slot or faction. Check point costs, restrictions and rulings.',
  alternates: { canonical: '/upgrades' },
};

export default async function UpgradesPage() {
  const entries = upgradeEntries(await getCardCatalog());
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Upgrades" description="Filter by slot and faction, or search for a phrase such as “spend a defense token”." />
      <BrowseGrid entries={entries} facets={upgradeFacets(entries)} groupBy="type" noun={{ one: 'upgrade', many: 'upgrades' }} layout="poker" />
    </div>
  );
}
