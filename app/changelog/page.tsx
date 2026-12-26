import type { Metadata } from 'next';
import { CommunityChanges } from './CommunityChanges';

export const metadata: Metadata = {
  title: 'Community Edition changelog',
  description: 'See new cards, point changes and errata by release for Community Edition and Nexus.',
};

export default function ChangelogPage() {
  return <CommunityChanges versioned />;
}
