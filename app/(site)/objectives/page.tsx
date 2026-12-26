import type { Metadata } from 'next';
import { getCardCatalog } from '@/lib/cards/catalog';
import { objectiveEntries, objectiveFacets } from '@/lib/cards/entries';
import { BrowseGrid } from '@/components/wiki/BrowseGrid';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';

export const revalidate = false;

export const metadata: Metadata = {
  title: 'Objectives',
  description: 'Look up setup instructions, special rules and scoring for Star Wars: Armada objectives.',
  alternates: { canonical: '/objectives' },
};

export default async function ObjectivesPage() {
  const entries = objectiveEntries(await getCardCatalog());
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Objectives" description="Select an objective to see how to set up the game and score victory points." />
      <BrowseGrid entries={entries} facets={objectiveFacets(entries)} groupBy="type" noun={{ one: 'objective', many: 'objectives' }} layout="poker" />
    </div>
  );
}
