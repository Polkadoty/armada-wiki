import type { Metadata } from 'next';
import { ARM_CHANGELOG_SOURCE } from '@/lib/armChangelog';
import { ExternalLink } from 'lucide-react';
import { ProseSheet } from '@/components/wiki/ProseSheet';

export const metadata: Metadata = {
  title: 'Resources',
  description: 'Community hubs, fleet and tournament tools, rules documents, stores and card printing for Star Wars: Armada players.',
  alternates: { canonical: '/resources' },
};

const resources = {
  community: [
    {
      name: 'Armada Legacy Discord',
      description: 'Community Discord for Armada Legacy discussion, fleet building and finding games',
      url: 'https://discord.gg/armadalegacy',
    },
    {
      name: 'r/StarWarsArmada',
      description: 'Reddit community for Star Wars: Armada players',
      url: 'https://reddit.com/r/StarWarsArmada',
    },
    {
      name: 'Armada YouTube',
      description: 'YouTube search for Armada battle reports, tutorials and strategy videos',
      url: 'https://www.youtube.com/results?search_query=star+wars+armada',
    },
  ],
  tools: [
    {
      name: 'Star Forge Fleet Builder',
      description: 'Build, save, print and share Armada fleets online',
      url: 'https://star-forge.tools',
    },
    {
      name: 'T5 Tools',
      description: 'Tournament pairings, scoring and results tracking',
      url: 'https://t5.tools',
    },
  ],
  purchasing: [
    {
      name: 'Fantasy Flight Games',
      description: 'Browse the original Armada product catalog',
      url: 'https://www.fantasyflightgames.com/en/products/star-wars-armada/',
    },
    {
      name: 'Amazon',
      description: 'Search new and used Star Wars: Armada listings',
      url: 'https://www.amazon.com/s?k=star+wars+armada',
    },
    {
      name: 'Miniature Market',
      description: 'Check prices and availability for Armada miniatures',
      url: 'https://www.miniaturemarket.com/searchresults?q=star+wars+armada',
    },
  ],
  printing: [
    {
      name: 'Armada Legacy Print Files',
      description: 'Print-ready files for Armada Legacy expansion cards',
      url: 'https://armadalegacy.com/print',
    },
    {
      name: 'MakePlayingCards',
      description: 'Custom card printing service for community and expansion cards',
      url: 'https://www.makeplayingcards.com/',
    },
  ],
  rules: [
    {
      name: 'Armada Reference Manual',
      description: `Download the manual used for wiki rulings (${ARM_CHANGELOG_SOURCE.currentVersion} PDF)`,
      url: ARM_CHANGELOG_SOURCE.fullDocumentUrl,
    },
    {
      name: 'Armada Legacy Rules',
      description: 'Rules and FAQ for Armada Legacy',
      url: 'https://armadalegacy.com/rules',
    },
  ],
};

const SECTIONS: Array<{ title: string; items: Array<{ name: string; description: string; url: string }> }> = [
  { title: 'Community', items: resources.community },
  { title: 'Tools', items: resources.tools },
  { title: 'Rules', items: resources.rules },
  { title: 'Products and stores', items: resources.purchasing },
  { title: 'Printing cards', items: resources.printing },
];

export default function ResourcesPage() {
  return (
    <ProseSheet title="Resources" intro="Find a game, build a fleet or print the cards you need.">
      {SECTIONS.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <ul className="not-prose grid gap-3 sm:grid-cols-2">
            {section.items.map((item) => (
              <li key={item.url}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col rounded-md border border-rulebook-accent/15 bg-white/50 px-4 py-3 transition-colors hover:border-rulebook-accent/40"
                >
                  <span className="flex items-center gap-2 font-bold text-rulebook-ink group-hover:text-rulebook-accent">
                    {item.name}
                    <ExternalLink className="size-3.5 text-rulebook-muted" aria-hidden />
                  </span>
                  <span className="mt-0.5 text-sm text-rulebook-muted">{item.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </ProseSheet>
  );
}
