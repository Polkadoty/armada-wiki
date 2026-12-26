import type { Metadata } from 'next';
import Link from 'next/link';
import { ProseSheet } from '@/components/wiki/ProseSheet';

export const metadata: Metadata = {
  title: 'Getting started',
  description: 'Learn how ships, squadrons, upgrades and objectives work in Star Wars: Armada. Find cards and rulings for your first fleet.',
  alternates: { canonical: '/guide' },
};

export default function GuidePage() {
  return (
    <ProseSheet title="Getting started" intro="A quick guide to Armada cards and building your first fleet.">
      <p>
        In Star Wars: Armada, each player builds a fleet within an agreed point limit. You score points for destroying enemy ships and squadrons.
        The objective can give you other ways to score.
      </p>

      <h2>The four kinds of cards</h2>
      <ul>
        <li>
          <Link href="/ships">Ships</Link> form the core of your fleet. The dice in each hull zone show what you can roll when you attack
          from that side. The navigation chart shows how sharply the ship can turn at each speed.
        </li>
        <li>
          <Link href="/squadrons">Squadrons</Link> are starfighters and small craft. Keywords such as BOMBER, ESCORT and SWARM define their roles,
          and aces are unique squadrons with their own abilities.
        </li>
        <li>
          <Link href="/upgrades">Upgrades</Link> add abilities to a ship or your fleet. Match the icon on the upgrade to a slot on the ship
          and check the card for restrictions.
        </li>
        <li>
          <Link href="/objectives">Objectives</Link> set the scenario. In a standard game, each fleet brings one Assault, one Defense and one
          Navigation objective. The first player chooses one of the second player’s three cards.
        </li>
      </ul>

      <h2>Finding cards</h2>
      <ul>
        <li>Press <kbd>/</kbd> to search. Try a ship name, a keyword like Bomber or a phrase from a card.</li>
        <li>To find a small Rebel ship, open <Link href="/ships?faction=rebel">Rebel ships</Link> and select Small. Copy the link to share your filtered list.</li>
        <li>Open a card for its stats and related cards. Check <Link href="/rulings">Rulings</Link> for timing questions and card interactions.</li>
        <li><Link href="/compare">Compare</Link> shows up to four cards of the same type side by side.</li>
        <li>Use <strong>Favorite</strong> on a card page to save it to your <Link href="/favorites">favorites</Link> in this browser.</li>
      </ul>

      <h2>Building a fleet</h2>
      <p>
        Build your fleet in <a href="https://star-forge.tools">Star Forge</a> to check the point total, spot fleet-building errors and print your cards.
      </p>
    </ProseSheet>
  );
}
