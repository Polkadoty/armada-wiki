import type { Metadata } from 'next';
import Link from 'next/link';
import { ProseSheet } from '@/components/wiki/ProseSheet';

export const metadata: Metadata = {
  title: 'About',
  description: 'Where the Armada Wiki gets its card data and rulings, and how to report a problem.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <ProseSheet title="About" intro="A community reference for Star Wars: Armada.">
      <p>
        Armada players maintain this wiki. We have no affiliation with Fantasy Flight Games or Atomic Mass Games.
      </p>

      <h2>Card data</h2>
      <p>Card data comes from the Swarmada API, the same source Star Forge uses. The Content filter lets you choose which cards to show.</p>
      <ul>
        <li><strong>Core.</strong> Official Star Wars: Armada cards.</li>
        <li><strong>Community.</strong> New cards and revisions from Community Edition. When a card changes, the wiki shows the revised version.</li>
        <li><strong>Nexus.</strong> A community expansion adding new ships, squadrons and upgrades.</li>
      </ul>
      <p>
        To see how a card has changed, open the <Link href="/changelog">Community Edition changelog</Link>. If a card has two designs, select <strong>Original printing</strong> below the image to switch between them.
      </p>

      <h2>Rulings</h2>
      <p>
        The <Link href="/rulings">Rulings</Link> section follows the Armada Reference Manual. The{' '}
        <Link href="/changelog/arm">Reference Manual changelog</Link> highlights wording changes in each revision.
      </p>

      <h2>Related tools</h2>
      <ul>
        <li><a href="https://star-forge.tools">Star Forge</a> lets you build, save, print and share fleets.</li>
        <li><a href="https://t5.tools">T5 Tools</a> handles tournament pairings, scoring and results.</li>
      </ul>

      <h2>Report a problem</h2>
      <p>
        Use <strong>Report a bug</strong> in the footer to flag wrong card data or site issues. You can also leave a comment directly on any card
        page.
      </p>
    </ProseSheet>
  );
}
