import type { Metadata } from 'next';
import { CommunityChanges } from '../CommunityChanges';

export const metadata: Metadata = {
  title: 'Community Edition changelog by release',
  description: 'Card additions, points changes and errata by release for Legacy, ARC and Community Edition.',
};

export default function VersionedChangelogPage() {
  return <CommunityChanges versioned />;
}
