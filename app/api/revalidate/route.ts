import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  CARD_CATALOG_TAG,
  datasetFingerprint,
  getCatalogManifest,
  getLiveCatalogManifest,
} from '@/lib/cardApi';
import { RULINGS_DATASETS } from '@/lib/rulings/data';
import { CARD_DATASETS } from '@/lib/cards/catalog';

// Rebuilds the server-rendered card pages (rulings, changelog) only when the card API's
// data has actually changed. Called by the-isb-api after it deploys (POST) and by a
// daily Vercel cron as a backstop (GET); both are no-ops unless a watched dataset's
// content hash differs from the one the current pages were built from.

export const dynamic = 'force-dynamic';

/** Datasets rendered on the server: the rulings, the card pages, the changelog and the rulebook. */
const WATCHED_DATASETS = [...new Set([
  ...Object.values(RULINGS_DATASETS),
  ...CARD_DATASETS,
  // The Community changelog compares Community cards with their core/ARC/Legacy forms.
  'ships', 'community-ships',
  'arc-ships', 'arc-squadrons', 'arc-upgrades', 'arc-objectives',
  'legacy-ships', 'legacy-squadrons', 'legacy-upgrades',
  'rules-reference', 'corellian-conflict-campaign', 'rebellion-in-the-rim-campaign', 'tournament-regulations',
])];

function authorized(request: Request, rulings: boolean): boolean {
  const secrets = (rulings
    ? [process.env.RULINGS_REVALIDATE_SECRET]
    : [process.env.REVALIDATE_SECRET, process.env.CRON_SECRET]).filter(Boolean);
  const header = request.headers.get('authorization') ?? '';
  return secrets.some((secret) => header === `Bearer ${secret}`);
}

async function handle(request: Request) {
  const rulings = request.method === 'POST' && new URL(request.url).searchParams.get('scope') === 'rulings';
  if (!authorized(request, rulings)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  if (rulings) {
    revalidateTag('published-rulings', { expire: 0 });
    return NextResponse.json({ revalidated: true });
  }

  let built, live;
  try {
    [built, live] = await Promise.all([getCatalogManifest(), getLiveCatalogManifest()]);
  } catch (error) {
    // Leave the current pages in place; the caller can retry.
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 502 });
  }

  const changed = WATCHED_DATASETS.filter(
    (key) => datasetFingerprint(built.files[key]) !== datasetFingerprint(live.files[key]),
  );
  if (changed.length > 0) {
    // Expire immediately: the next visit to each page renders it from the new data.
    revalidateTag(CARD_CATALOG_TAG, { expire: 0 });
  }

  return NextResponse.json({
    revalidated: changed.length > 0,
    changed,
    builtFrom: built.globalLastModified ?? null,
    live: live.globalLastModified ?? null,
  });
}

export const GET = handle;
export const POST = handle;
