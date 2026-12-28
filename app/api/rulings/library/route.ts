import { rulingCatalog } from '@/lib/rulings/catalog';

// The editor can browse the same cached snapshot as the wiki while the
// authenticated queue loads. Writes always validate against the live route.
export const dynamic = 'force-static';
export const revalidate = 300;

export async function GET() {
  return rulingCatalog(false);
}
