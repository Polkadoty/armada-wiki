import { createHash } from 'node:crypto';
import type { RulingCard, RuleEntry } from './build';

export interface Amendment {
  id: string;
  card: string;
  revision: number;
  action: 'add' | 'correct' | 'obsolete' | 'supersede';
  target: string | null;
  reason: string;
  entry: Pick<
    RuleEntry,
    'section' | 'text' | 'source' | 'date' | 'version'
  > | null;
}

export function cardId(card: RulingCard) {
  return [card.source, card.category, card.key].join(':');
}

// Legacy prose and Rules Reference paragraphs have no upstream IDs. Fail closed
// if their wording changes instead of applying a decision to a different paragraph.
export function resolveRulings(cards: RulingCard[], amendments: Amendment[]) {
  const groups = new Map<string, Amendment[]>();
  for (const change of amendments) {
    const group = groups.get(change.card) ?? [];
    group.push(change);
    groups.set(change.card, group);
  }
  return cards.map((card) => {
    const key = cardId(card);
    const seen = new Map<string, number>();
    const rules: RuleEntry[] = card.rules.map((rule) => {
      const base =
        rule.id ||
        'legacy-' +
          createHash('sha256')
            .update(JSON.stringify([rule.section, rule.text, rule.source]))
            .digest('hex');
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return { ...rule, id: n ? base + '-' + n : base };
    });
    let revision = 0;
    for (const change of groups.get(key) ?? []) {
      if (change.revision !== ++revision)
        throw new Error('Incomplete ruling history for ' + key);
      if (change.action !== 'add') {
        const original = rules.find(
          (rule) => rule.id === change.target && !rule.defunct,
        );
        if (!original)
          throw new Error('Unresolved ruling ' + change.target + ' for ' + key);
        if (change.action === 'correct') {
          Object.assign(original, change.entry);
          continue;
        }
        original.defunct = true;
        original.explanation = change.reason;
      }
      if (change.entry)
        rules.push({
          ...change.entry,
          id: change.id,
          defunct: false,
          explanation: '',
        });
    }
    return { ...card, rules, revision };
  });
}
