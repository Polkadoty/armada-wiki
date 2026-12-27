# Armada Wiki

Reference and discovery site for Star Wars: Armada cards/content (ships, squadrons, upgrades, objectives) across multiple formats.

## Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (comments / bug reports)

## Ecosystem Role

`armada-wiki` is the read-focused companion app in the Armada suite:

- Browses and visualizes card metadata from `the-isb-api`
- Supports multiple content packs/formats used by Star Forge
- Provides resource links and supporting player documentation

## Integration Points

- Primary data source: `https://api.swarmada.wiki`
- Backup data source: `https://api-backup.swarmada.wiki`
- Deep-links to Star Forge (`https://star-forge.tools`) from resources/about pages
- Uses browser cache/localStorage data strategy compatible with Star Forge content keys

## Routing

`/` redirects to `/rulings`, the **Rulings** reference: server-rendered App Router
pages (`app/rulings/`) built from the card API and regenerated hourly. The model lives in
`lib/rulings/` — `build.ts` (pure: normalizes cards and rulings, applies the Community
layer, builds cross-links; covered by `npm run test:rulings`), `pages.ts` (every page and
the navigation) and `data.ts` (fetching). The rulings used to be static HTML under
`public/rulings/`; `next.config.ts` redirects those `.html` URLs, and card anchors are
unchanged.

The card wiki pages live at their own routes (`/ships`, `/squadrons`, …). `/changelog` is
the Community Edition changelog and `/changelog/arm` mirrors the Armada Reference Manual
changelog (`lib/armChangelog.ts`).

## Content

The wiki and rulings cover **Core + Community + Nexus**. A Community erratum replaces the
core card it amends (matched by API key: strip `-community`, then `-errata`); Community
cards with no core counterpart are added. ARC, Legacy, Legends, Naboo and beta/playtest
content are not fetched.

## Features

- Browse pages for ships, squadrons, upgrades, objectives
- Detail pages for individual cards
- Rulings reference in the Armada Reference Manual's layout and typefaces
- Favorites and compare pages
- Bug report and comments APIs

## Development

### Prerequisites

- Node.js 18+
- npm

### Environment

Use `.env.local` (see `.env.local.example`):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
REVALIDATE_SECRET=   # bearer token the-isb-api sends to /api/revalidate
CRON_SECRET=         # set by Vercel for the daily backstop cron
```

### Card data refresh

Server-rendered pages (`/rulings/**`, `/changelog`) are static until the card data
changes. They read the API's manifest (`/lastModified`) under the `card-catalog` cache
tag and its immutable, hash-addressed `/catalog/<dataset>.<hash>.json` snapshots
(`lib/cardApi.ts`). `POST /api/revalidate` (from the-isb-api's
`refresh-consumers.yml` workflow) and a daily `GET` (Vercel cron, `vercel.json`) compare
the live manifest's hashes with the ones the pages were built from and invalidate the
tag only when a watched dataset changed.

### Commands

```bash
npm install
npm run dev
npm run lint
npm run build
npm run start
```

Build note:
- In restricted environments, Turbopack may fail due sandbox process/port limits. Use:

```bash
npm run build -- --webpack
```

## Project Layout

- `app/` routes and server handlers
- `components/` UI and feature components
- `hooks/` client data hooks
- `utils/dataFetcher.ts` API fetching + caching
- `lib/` Supabase and shared helpers

## Related Repos

- `the-isb-api` (card/content backend)
- `armada-list-builder` (Star Forge listbuilder)
- `armadacommunity` (community portal)
- `t5-tools` (tournament platform)

## License

Fan/community project.

### Live rulings

The wiki resolves approved amendments after Community inheritance and Rules Reference deduplication.
A decision applies to one effective card identified by source, category and API key.
An amendment against a Community printing leaves the original Core printing unchanged.
The public feed contains editorial decisions only. The wiki's `GET /api/rulings` returns the
resolved catalog with a per-card revision and section names. It bypasses the amendment cache
for reviewers. The normal wiki and web print view share a five-minute cache, invalidated by
an authenticated Community POST to `/api/revalidate?scope=rulings`.

Roll out in this order.

1. In the ISB API checkout, run `node scripts/build/rulingIds.mjs`. Use `--write` to assign
   missing IDs to new structured rules before committing their source files. Preserve IDs
   through corrections. Build and publish the eight catalog datasets using the usual API pipeline.
2. On a fresh Community database, apply migration 023 once. Deploy Community with its existing
   Supabase configuration, `RULINGS_WIKI_URL` set to the wiki origin without a trailing slash
   (defaults to https://armada.wiki), and a dedicated server-only `RULINGS_REVALIDATE_SECRET`.
   Check that Community GET `/api/rulings/published` returns schema 1 and an array of changes.
3. Deploy the wiki with the same `RULINGS_REVALIDATE_SECRET` and `RULINGS_FEED_URL` set to the
   full Community published endpoint URL. Leaving the feed unset runs the static baseline alone
   and disables editorial reads. Do not disable it after publication, since this would hide decisions.
4. Verify wiki GET `/api/rulings` and Community `/admin/moderation?tab=rulings`. Use an isolated
   database and matched preview origins for test publications. Wiki moderators with a confirmed
   email can propose edits. Wiki admins and super admins can also publish or reject them.
   When proposals conflict, reject the stale proposal and resubmit against the current card.

A correction preserves the ruling ID. Supersession retires the old ID and uses the proposal UUID
for the replacement. Standalone additions use the proposal UUID too. Reasons are public.
Legacy prose and Rules Reference paragraphs use content-derived IDs. Before changing those
paragraphs or renaming/removing a card, check published references. A missing target or
revision gap stops regeneration to prevent serving an incorrect decision. Restore the reference
before retrying. The standalone KARM generator and clients reading only the static API will
continue to see the baseline until they adopt the feed or a later export pipeline.
