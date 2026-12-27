import { getRulingsData } from '@/lib/rulings/data';
import { cardId } from '@/lib/rulings/amendments';
import { RULE_SECTION_LABELS } from '@/lib/rulings/build';

export const dynamic = 'force-dynamic';

// Editorial reads need the latest committed revision even during ISR refresh.
export async function GET() {
  if (!process.env.RULINGS_FEED_URL)
    return new Response('Feed not configured', { status: 503 });
  const { cards, warnings } = await getRulingsData(true);
  if (warnings.length)
    return new Response('Catalog incomplete', { status: 503 });
  return Response.json(
    {
      sections: Object.fromEntries(
        Object.entries(RULE_SECTION_LABELS).filter(
          ([key]) => key !== 'card_text',
        ),
      ),
      cards: cards.map((card) => ({
        id: cardId(card),
        name: card.name,
        image: card.image,
        cardText: card.cardText,
        rules: card.rules.filter((rule) => rule.section !== 'card_text'),
        revision: card.revision,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
