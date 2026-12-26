import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getCardCatalog } from '@/lib/cards/catalog';
import { compareCards } from '@/lib/cards/compare';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';
import { CompareTool } from '@/components/wiki/CompareTool';

export const revalidate = false;

export const metadata: Metadata = {
  title: 'Compare cards',
  description: 'Compare point costs and card stats for up to four Star Wars: Armada ships, squadrons or upgrades.',
  alternates: { canonical: '/compare' },
};

export default async function ComparePage() {
  const cards = compareCards(await getCardCatalog());
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Compare" description="Compare up to four cards of the same type. Copy the page link to share your comparison." />
      <Suspense>
        <CompareTool cards={cards} />
      </Suspense>
    </div>
  );
}
