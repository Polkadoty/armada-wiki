import type { Metadata } from 'next';
import { CommunityChanges } from './CommunityChanges';

export const metadata: Metadata = {
  title: 'Community Edition changelog',
  description: 'Every points change, errata and new card in the Community Edition card set.',
};

export default function ChangelogPage() {
  return <CommunityChanges versioned={false} />;
}
