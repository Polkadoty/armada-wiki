import type { Metadata } from 'next';
import { CommunityChanges } from '../CommunityChanges';

export const metadata: Metadata = {
  title: 'Overall Community Edition changelog',
  description: 'All Community Edition changes since the final FFG and AMG card set.',
};

export default function OverallChangelogPage() {
  return <CommunityChanges versioned={false} />;
}
