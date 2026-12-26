import type { Metadata } from 'next';
import { BrowseHeader } from '@/components/wiki/BrowseHeader';
import { FavoritesList } from '@/components/wiki/FavoritesList';

export const metadata: Metadata = {
  title: 'Favorites',
  description: 'Your saved Armada Wiki cards.',
  robots: { index: false },
};

export default function FavoritesPage() {
  return (
    <div className="wiki-sheet">
      <BrowseHeader title="Favorites" description="Favorites are saved in this browser only." />
      <FavoritesList />
    </div>
  );
}
