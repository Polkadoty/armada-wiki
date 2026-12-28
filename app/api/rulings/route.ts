import { rulingCatalog } from '@/lib/rulings/catalog';

export const dynamic = 'force-dynamic';

// Editorial reads need the latest committed revision even during ISR refresh.
export async function GET() {
  return rulingCatalog(true);
}
