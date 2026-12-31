export type ChangelogEntityType = 'ship' | 'squadron' | 'upgrade' | 'objective';

type JsonObject = Record<string, unknown>;

interface SourcePayloads {
  ships: JsonObject;
  squadrons: JsonObject;
  upgrades: JsonObject;
  objectives: JsonObject;
}

interface RawEntity {
  id: string;
  entityType: ChangelogEntityType;
  item: JsonObject;
  name: string;
  factions: string[];
  source: 'community' | 'core' | 'arc' | 'legacy';
}

export interface ChangelogFieldChange {
  path: string;
  label: string;
  before: string;
  after: string;
  longForm: boolean;
  summary: string;
}

export interface ChangelogEntry {
  squadron?: { name: string; silhouette?: string };
  id: string;
  entityType: ChangelogEntityType;
  name: string;
  factions: string[];
  status: 'added' | 'changed';
  points?: number;
  pointChange?: {
    before: number;
    after: number;
    direction: 'increase' | 'decrease';
  };
  changes: ChangelogFieldChange[];
  keywordUpdates: string[];
  additionDetails: string[];
  rulingCount: number;
  inheritedRulingCount: number;
  baselineFound: boolean;
}

export interface ChangelogCategory {
  id: string;
  title: string;
  entries: ChangelogEntry[];
}

export interface ChangelogSection {
  id: string;
  title: string;
  faction?: string;
  categories: ChangelogCategory[];
}

export interface ChangelogSummary {
  total: number;
  added: number;
  changed: number;
  pointChanges: number;
  rulesChanges: number;
  inheritedRulings: number;
  missingBaselines: number;
}

export interface ChangelogGroup {
  sections: ChangelogSection[];
  summary: ChangelogSummary;
}

export interface ChangelogRelease extends ChangelogGroup {
  id: string;
  title: string;
  date?: string;
}

export interface CommunityChangelog extends ChangelogGroup {
  releases: ChangelogRelease[];
  lastModified?: string;
  warnings: string[];
}

export interface ChangelogPayloads {
  community: SourcePayloads;
  core: SourcePayloads;
  arc: SourcePayloads;
  legacy: SourcePayloads;
  lastModified?: string;
  warnings?: string[];
}

// Kept in step with CARD_CATALOG_TAG in lib/cardApi.ts (this module stays import-free so
// its tests can load it directly): the changelog is rebuilt when the card data changes.
const CARD_CATALOG_TAG = 'card-catalog';

const EMPTY_SOURCE: SourcePayloads = {
  ships: {},
  squadrons: {},
  upgrades: {},
  objectives: {},
};

const IGNORED_GAMEPLAY_FIELDS = new Set([
  '_id',
  'author',
  'alias',
  'team',
  'release',
  'pointsHistory',
  'expansion',
  'artwork',
  'cardimage',
  'silhouette',
  'blueprint',
  'nicknames',
  'rules',
  'inheritRules',
  'rulings',
  'errata',
  'source',
  'chassis',
  'chassis_name',
  'name',
  'ace-name',
  'squadron_type',
  'faction',
  'type',
]);

const FIELD_LABELS: Record<string, string> = {
  ability: 'Card text',
  setup: 'Setup',
  special_rule: 'Special rule',
  end_of_round: 'End of round',
  end_of_game: 'End of game',
  victory_tokens: 'Victory tokens',
  victory_tokens_points: 'Victory token value',
  objective_tokens: 'Objective tokens',
  objective_tokens_type: 'Objective token type',
  objective_tokens_count: 'Objective token count',
  command_tokens: 'Command tokens',
  command_tokens_type: 'Command token type',
  command_tokens_value: 'Command token value',
  command_tokens_count: 'Command token count',
  hull: 'Hull',
  speed: 'Speed',
  size: 'Size',
  unique: 'Unique',
  irregular: 'Irregular',
  modification: 'Modification',
  bound_shiptype: 'Bound ship type',
  traits: 'Traits',
  upgrades: 'Upgrade slots',
  'values.command': 'Command',
  'values.squadron': 'Squadron',
  'values.engineer': 'Engineering',
  'tokens.def_scatter': 'Scatter tokens',
  'tokens.def_evade': 'Evade tokens',
  'tokens.def_brace': 'Brace tokens',
  'tokens.def_redirect': 'Redirect tokens',
  'tokens.def_contain': 'Contain tokens',
  'tokens.def_salvo': 'Salvo tokens',
  'armament.anti-squadron': 'Anti-squadron armament',
  'armament.anti-ship': 'Anti-ship armament',
  'armament.asa': 'Anti-squadron armament',
  'armament.front': 'Front armament',
  'armament.rear': 'Rear armament',
  'armament.left': 'Left armament',
  'armament.right': 'Right armament',
  'armament.left_aux': 'Left auxiliary armament',
  'armament.right_aux': 'Right auxiliary armament',
  'chassis_stats.size': 'Size',
  'chassis_stats.hull': 'Hull',
  'chassis_stats.speed': 'Navigation chart',
  'chassis_stats.shields.front': 'Front shields',
  'chassis_stats.shields.rear': 'Rear shields',
  'chassis_stats.shields.left': 'Left shields',
  'chassis_stats.shields.right': 'Right shields',
  'chassis_stats.shields.left_aux': 'Left auxiliary shields',
  'chassis_stats.shields.right_aux': 'Right auxiliary shields',
};

const UPGRADE_TYPE_LABELS: Record<string, string> = {
  commander: 'Commanders',
  officer: 'Officers',
  title: 'Titles',
  'fleet-command': 'Fleet Commands',
  'fleet-support': 'Fleet Support',
  'boarding-team': 'Boarding Teams',
  'weapons-team': 'Weapons Teams',
  'weapons-team-offensive-retro': 'Weapons Team / Offensive Retrofit',
  'offensive-retro': 'Offensive Retrofits',
  'defensive-retro': 'Defensive Retrofits',
  'experimental-retro': 'Experimental Retrofits',
  'support-team': 'Support Teams',
  'ion-cannon': 'Ion Cannons',
  ordnance: 'Ordnance',
  turbolaser: 'Turbolasers',
  'super-weapon': 'Superweapons',
};

const FACTION_LABELS: Record<string, string> = {
  empire: 'Galactic Empire',
  rebel: 'Rebel Alliance',
  separatist: 'Separatist Alliance',
  republic: 'Galactic Republic',
  scum: 'Scum and Villainy',
  'new-republic': 'New Republic',
  resistance: 'Resistance',
  'first-order': 'First Order',
  chiss: 'Chiss Ascendancy',
  impwar: 'Imperial Warlords',
};

const SECTION_ORDER = [
  'empire',
  'rebel',
  'separatist',
  'republic',
  'scum',
  'new-republic',
  'resistance',
  'first-order',
  'chiss',
  'impwar',
  'upgrade-cards',
  'objectives',
];

const CATEGORY_ORDER = [
  'commander',
  'ships',
  'squadrons',
  'fleet-command',
  'fleet-support',
  'boarding-team',
  'officer',
  'title',
  'weapons-team',
  'weapons-team-offensive-retro',
  'offensive-retro',
  'defensive-retro',
  'experimental-retro',
  'support-team',
  'ion-cannon',
  'ordnance',
  'turbolaser',
  'super-weapon',
  'assault',
  'defense',
  'navigation',
  'campaign',
  'scenario',
];

function asObject(value: unknown): JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizedFactions(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return [...new Set(values
    .filter((faction): faction is string => typeof faction === 'string')
    .map((faction) => faction.trim().toLowerCase())
    .filter(Boolean))];
}

function displayName(item: JsonObject, entityType: ChangelogEntityType): string {
  if (entityType === 'squadron') {
    return asString(item['ace-name']).trim() || asString(item.name).trim();
  }
  return asString(item.name).trim();
}

function aceSquadron(entity: RawEntity): ChangelogEntry['squadron'] {
  if (entity.entityType !== 'squadron' || !asString(entity.item['ace-name']).trim()) return;
  const name = asString(entity.item.name).trim();
  if (!name || name === entity.name) return;
  const silhouette = asString(entity.item.silhouette);
  return /^https:\/\/images\.swarmada\.wiki\/images\/[\w.-]+\.svg$/i.test(silhouette)
    ? { name, silhouette } : { name };
}

function sourceNeutralId(id: string): string {
  return id.replace(/-(community|arc|legacy)$/, '');
}

function baselineId(id: string): string {
  return sourceNeutralId(id).replace(/-errata$/, '');
}

function normalizedIdentityText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\{[^}]+\}/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function entityIdentity(entity: RawEntity, includeFaction = true): string {
  const itemType = asString(entity.item.type);
  const aceName = asString(entity.item['ace-name']);
  const faction = includeFaction ? entity.factions.slice().sort().join(',') : '';
  return [
    entity.entityType,
    normalizedIdentityText(entity.name),
    normalizedIdentityText(aceName),
    itemType,
    faction,
  ].join('|');
}

function flattenSource(source: RawEntity['source'], payloads: SourcePayloads): RawEntity[] {
  const entities: RawEntity[] = [];

  for (const entityType of ['squadrons', 'upgrades', 'objectives'] as const) {
    const singular = entityType.slice(0, -1) as Exclude<ChangelogEntityType, 'ship'>;
    for (const [id, value] of Object.entries(asObject(payloads[entityType]))) {
      const item = asObject(value);
      entities.push({
        id,
        entityType: singular,
        item,
        name: displayName(item, singular),
        factions: normalizedFactions(item.faction),
        source,
      });
    }
  }

  for (const chassisValue of Object.values(asObject(payloads.ships))) {
    const chassis = asObject(chassisValue);
    const chassisStats = {
      size: chassis.size,
      hull: chassis.hull,
      speed: chassis.speed,
      shields: chassis.shields,
    };
    for (const [id, value] of Object.entries(asObject(chassis.models))) {
      const model = asObject(value);
      const item: JsonObject = { ...model, chassis_stats: { ...chassisStats, hull: model.hull ?? chassis.hull } };
      delete item.hull;
      entities.push({
        id,
        entityType: 'ship',
        item,
        name: displayName(item, 'ship'),
        factions: normalizedFactions(item.faction),
        source,
      });
    }
  }

  return entities;
}

function normalizeRuleText(value: unknown): string {
  return asString(value)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function ruleFingerprint(value: unknown): string {
  const rule = asObject(value);
  return [
    normalizeRuleText(rule.type),
    normalizeRuleText(rule.source),
    normalizeRuleText(rule.date),
    normalizeRuleText(rule.version),
    normalizeRuleText(rule.text || value),
    rule.defunct === true ? 'defunct' : '',
    normalizeRuleText(rule.explanation),
  ].join('|');
}

function findHistoricalMatches(entity: RawEntity, historical: RawEntity[]): RawEntity[] {
  const exactId = sourceNeutralId(entity.id);
  const exact = historical.filter((candidate) =>
    candidate.entityType === entity.entityType && sourceNeutralId(candidate.id) === exactId
  );
  if (exact.length > 0) return exact;

  const strictIdentity = entityIdentity(entity);
  const strict = historical.filter((candidate) => entityIdentity(candidate) === strictIdentity);
  if (strict.length > 0) return strict;

  const looseIdentity = entityIdentity(entity, false);
  const loose = historical.filter((candidate) => entityIdentity(candidate, false) === looseIdentity);
  return loose.length === 1 ? loose : [];
}

function enrichRulings(entity: RawEntity, historical: RawEntity[]): {
  entity: RawEntity;
  inherited: number;
} {
  const communityRules = Array.isArray(entity.item.rules) ? entity.item.rules : [];
  const rules = [...communityRules];
  const fingerprints = new Set(rules.map(ruleFingerprint));
  let inherited = 0;

  for (const match of findHistoricalMatches(entity, historical)) {
    const historicalRules = Array.isArray(match.item.rules) ? match.item.rules : [];
    for (const rule of historicalRules) {
      const fingerprint = ruleFingerprint(rule);
      if (!fingerprints.has(fingerprint)) {
        fingerprints.add(fingerprint);
        rules.push(rule);
        inherited += 1;
      }
    }
  }

  return {
    entity: {
      ...entity,
      item: rules.length > 0 ? { ...entity.item, rules } : entity.item,
    },
    inherited,
  };
}

function findBaseline(entity: RawEntity, core: RawEntity[], historical: RawEntity[]): RawEntity | undefined {
  const expectedId = baselineId(entity.id);
  const exactCore = core.find((candidate) =>
    candidate.entityType === entity.entityType && sourceNeutralId(candidate.id) === expectedId
  );
  if (exactCore) return exactCore;

  const exactHistorical = historical.find((candidate) =>
    candidate.entityType === entity.entityType &&
    !candidate.id.includes('-errata-') &&
    baselineId(candidate.id) === expectedId
  );
  if (exactHistorical) return exactHistorical;

  const nonErrataCandidates = [...core, ...historical].filter((candidate) =>
    candidate.entityType === entity.entityType && !candidate.id.includes('-errata-')
  );
  const strictIdentity = entityIdentity(entity);
  const strict = nonErrataCandidates.filter((candidate) => entityIdentity(candidate) === strictIdentity);
  if (strict.length === 1) return strict[0];

  const looseIdentity = entityIdentity(entity, false);
  const loose = nonErrataCandidates.filter((candidate) => entityIdentity(candidate, false) === looseIdentity);
  return loose.length === 1 ? loose[0] : undefined;
}

function sanitizeGameplayValue(value: unknown, key?: string): unknown {
  if (key && IGNORED_GAMEPLAY_FIELDS.has(key)) return undefined;
  if (typeof value === 'string') {
    if (key === 'bound_shiptype') return sourceNeutralId(value.trim()) || undefined;
    return value.trim() || undefined;
  }
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const normalized = value
      .map((item) => sanitizeGameplayValue(item))
      .filter((item) => item !== undefined);
    return normalized.length > 0 ? normalized : undefined;
  }
  if (typeof value === 'object') {
    const normalized: JsonObject = {};
    for (const [childKey, childValue] of Object.entries(value as JsonObject)) {
      const cleaned = sanitizeGameplayValue(childValue, childKey);
      if (cleaned !== undefined) normalized[childKey] = cleaned;
    }
    return Object.keys(normalized).length > 0 ? normalized : undefined;
  }
  return value;
}

function flattenGameplay(value: unknown, prefix = '', output = new Map<string, unknown>()): Map<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value as JsonObject)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (child && typeof child === 'object' && !Array.isArray(child)) {
        flattenGameplay(child, path, output);
      } else {
        output.set(path, child);
      }
    }
  }
  return output;
}

function humanize(value: string): string {
  return value
    .replace(/^def_/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function fieldLabel(path: string): string {
  if (FIELD_LABELS[path]) return FIELD_LABELS[path];
  if (path.startsWith('abilities.')) return keywordLabel(path.slice('abilities.'.length));
  if (path.startsWith('restrictions.')) return humanize(path.slice('restrictions.'.length));
  if (path.startsWith('start_command.')) return `Starting ${humanize(path.slice('start_command.'.length)).toLowerCase()}`;
  if (path.startsWith('exhaust.')) return `Exhaust ${humanize(path.slice('exhaust.'.length)).toLowerCase()}`;
  return humanize(path.split('.').at(-1) || path);
}

function isDicePath(path: string, value: unknown): value is unknown[] {
  return path.startsWith('armament.') && Array.isArray(value) && value.length === 3;
}

function formatValue(path: string, value: unknown): string {
  if (value === undefined) return 'None';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (isDicePath(path, value)) {
    const [red, blue, black] = value.map((count) => Number(count) || 0);
    const dice = [
      red ? `${red} red` : '',
      blue ? `${blue} blue` : '',
      black ? `${black} black` : '',
    ].filter(Boolean);
    return dice.length > 0 ? dice.join(', ') : 'No dice';
  }
  if (Array.isArray(value)) {
    return value.map((item) => typeof item === 'string' ? humanize(item) : String(item)).join(', ') || 'None';
  }
  if (value && typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function clippedQuote(value: string, maxLength = 150): string {
  const compact = value.replace(/\s+/g, ' ').trim();
  const clipped = compact.length > maxLength
    ? `${compact.slice(0, maxLength - 1).trimEnd()}…`
    : compact;
  return `“${clipped}”`;
}

function fullQuote(value: string): string {
  const plainText = value
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return `“${plainText}”`;
}

function summarizeTextChange(before: string, after: string): string {
  if (before === 'None') return `Added ${fullQuote(after)}`;
  if (after === 'None') return `Removed ${fullQuote(before)}`;
  const beforeWords = before.split(/\s+/).filter(Boolean);
  const afterWords = after.split(/\s+/).filter(Boolean);
  let prefix = 0;
  while (
    prefix < beforeWords.length &&
    prefix < afterWords.length &&
    beforeWords[prefix] === afterWords[prefix]
  ) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < beforeWords.length - prefix &&
    suffix < afterWords.length - prefix &&
    beforeWords[beforeWords.length - 1 - suffix] === afterWords[afterWords.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const removed = beforeWords.slice(prefix, beforeWords.length - suffix).join(' ');
  const added = afterWords.slice(prefix, afterWords.length - suffix).join(' ');
  if (!removed && added) return `Added ${clippedQuote(added)}`;
  if (removed && !added) return `Removed ${clippedQuote(removed)}`;
  if (removed.length + added.length <= 230) {
    return `Changed ${clippedQuote(removed)} to ${clippedQuote(added)}`;
  }
  return `Updated card text: ${fullQuote(after)}`;
}

function summarizeFieldChange(path: string, label: string, before: string, after: string): string {
  if (/ability|rule|setup|end_of/.test(path)) return summarizeTextChange(before, after);

  if (path === 'start_command' && before === 'None') return `Starts with ${after}.`;
  if (path === 'exhaust' && before === 'None') return `Spend ${after} to ready this card.`;

  if (path.startsWith('tokens.')) {
    const beforeCount = Number(before);
    const afterCount = Number(after);
    if (Number.isFinite(beforeCount) && Number.isFinite(afterCount)) {
      const delta = afterCount - beforeCount;
      if (delta !== 0) {
        const count = Math.abs(delta);
        const tokenName = label.replace(/ tokens?$/i, '').toLowerCase();
        return `${delta > 0 ? 'Gains' : 'Loses'} ${count} ${tokenName} token${count === 1 ? '' : 's'}.`;
      }
    }
  }

  if (path.startsWith('abilities.')) {
    const absent = (value: string) => ['No', 'None', '0'].includes(value);
    const keyword = (value: string) => Number(value) > 1 ? `${label} ${value}` : label;
    if (absent(before) && !absent(after)) return `Gained the “${keyword(after)}” keyword.`;
    if (!absent(before) && absent(after)) return `Lost the “${keyword(before)}” keyword.`;
  }

  if (path === 'modification') {
    if (before === 'Yes' && after === 'No') return 'Loses Modification.';
    if (before === 'No' && after === 'Yes') return 'Gains Modification.';
  }

  if (path === 'objective_tokens') {
    return after === 'Yes' ? 'Added objective tokens.' : 'Removed objective tokens.';
  }
  if (path === 'victory_tokens_points' && Number(after) > 0) {
    return before === '0' || before === 'None'
      ? `Each victory token is worth ${after} points.`
      : `Victory tokens are now worth ${after} points each (previously ${before}).`;
  }
  if (path === 'victory_tokens') {
    if (before === 'No' && after === 'Yes') return 'Objective gains victory token scoring.';
    if (before === 'Yes' && after === 'No') return 'Objective loses victory token scoring.';
  }

  if (before === 'None') return `Added ${label.toLowerCase()}: ${after}.`;
  if (after === 'None') return `Removed ${label.toLowerCase()}: ${before}.`;
  return `${label} changed from ${before} to ${after}.`;
}

function keywordLabel(keyword: string): string {
  if (keyword === 'ai-battery') return 'AI: Battery';
  if (keyword === 'ai-antisquadron') return 'AI: Anti-Squadron';
  return humanize(keyword);
}

function additionDetails(entity: RawEntity): string[] {
  if (entity.entityType === 'upgrade') {
    const details: string[] = [];
    const textFields: Array<[string, string]> = [
      ['ability', 'Card text'],
      ['setup', 'Setup'],
      ['special_rule', 'Special rule'],
      ['end_of_round', 'End of round'],
      ['end_of_game', 'End of game'],
    ];
    for (const [field, label] of textFields) {
      const value = asString(entity.item[field]).trim();
      if (value) details.push(`${label}: ${fullQuote(value)}`);
    }
    return details;
  }

  if (entity.entityType === 'squadron') {
    const keywords = Object.entries(asObject(entity.item.abilities))
      .flatMap(([keyword, value]) => {
        if (value === true) return [keywordLabel(keyword)];
        if (typeof value === 'number' && value > 0) return [`${keywordLabel(keyword)} ${value}`];
        return [];
      });
    const details = keywords.length > 0 ? [`Keywords: ${keywords.join(', ')}.`] : [];
    const ability = asString(entity.item.ability).trim();
    if (ability) details.push(`Card text: ${fullQuote(ability)}`);
    return details;
  }

  if (entity.entityType === 'ship') {
    const size = asString(asObject(entity.item.chassis_stats).size).trim();
    return size ? [`Ship size: ${humanize(size)}.`] : [];
  }

  return [];
}

function comparableText(text: string) {
  return normalizeRuleText(text).replace(/\*/g, '').replace(/["']/g, "'").trim();
}

// A command's icon and quantity describe one cost or starting supply.
function groupCommandTokens(fields: Map<string, unknown>) {
  for (const [prefix, countKey, iconKey] of [
    ['start_command', 'start_amount', 'start_icon'],
    ['exhaust', 'ready_amount', 'ready_token'],
  ]) {
    const count = Number(fields.get(`${prefix}.${countKey}`));
    const icons = fields.get(`${prefix}.${iconKey}`);
    if (!count && !icons) {
      fields.delete(`${prefix}.${countKey}`);
      continue;
    }
    if (!Array.isArray(icons) || icons.length !== 1 || typeof icons[0] !== 'string' || !(count > 0)) continue;
    const names: Record<string, string> = { nav: 'navigate', any: 'command', cf: 'concentrate fire', eng: 'repair', squad: 'squadron' };
    const name = names[icons[0]] ?? humanize(icons[0]).toLowerCase();
    fields.set(prefix, `${count} ${name} token${count === 1 ? '' : 's'}`);
    fields.delete(`${prefix}.${countKey}`);
    fields.delete(`${prefix}.${iconKey}`);
  }
}

// Summarize CE-01 gameplay changes while retaining the printed text for comparison.
const CE01_OBJECTIVES: Record<string, Record<string, string>> = {
  'advanced-gunnery': { setup: 'Neither player can choose a flotilla as their objective ship.' },
  'intel-sweep': { setup: 'Neither player can choose a flotilla as their objective ship.' },
  'most-wanted': { setup: 'The second player must choose a non-flotilla ship from each fleet.' },
  'marked-for-destruction': {
    setup: 'The second player places all obstacles, including both purrgils.',
    special_rule: 'A close–medium range critical effect can move a purrgil at distance 1–2 of the defender instead of marking the defender. Purrgil damage to the first player’s ships is faceup.',
  },
  'opening-salvo': {
    special_rule: 'Salvo attacks no longer trigger the bonus dice or spend the objective token.',
    end_of_game: 'Instead of both players scoring half points, the second player gains 1 victory token per enemy ship still in play with at least 1 damage card.',
  },
  'targeting-beacons': {
    setup: 'The second player places 2 objective tokens. Players previously alternated placing 4.',
    special_rule: 'Against a defender at distance 1–2 of a beacon, either player can use a critical effect to cancel all attack dice, deal 1 faceup damage card and gain 1 victory token.',
  },
  'fire-lanes': {
    setup: 'Place the 3 tokens beyond distance 5 of every setup edge and beyond distance 1 of each other. The first player can move each token up to distance 1 instead of 2.',
  },
  'jamming-barrier': {
    setup: 'Each of the second player’s ships starts with 1 objective token.',
    special_rule: 'The barrier now obstructs only the first player’s attacks instead of removing half the attack dice. When targeted, the second player can discard a token to remove 3 attack dice.',
    end_of_round: 'Ships beyond distance 3 of the barrier tokens must discard an objective token.',
    end_of_game: 'The second player scores 1 victory token per ship with an objective token.',
  },
  'dangerous-territory': {
    special_rule: 'At distance 1–2 of an obstacle, the second player’s ships can increase 1 yaw value by 1 during Determine Course.',
  },
  'hyperspace-migration': {
    setup: 'Place tokens at distance 5 of opposite short edges and beyond distance 5 of a player’s edge. Place obstacles afterward, beyond distance 5 of the tokens.',
    special_rule: 'Purrgils enter centered on the line between the tokens. Ships exchange objective tokens for victory tokens at the end of the Status Phase.',
    end_of_round: 'After a purrgil moves at least distance 1, ships at distance 1 of it without an objective token gain one.',
  },
  'navigational-hazards': {
    end_of_round: 'The second player moves all obstacles except the station, ending within distance 1–2 of their old positions and beyond distance 1 of other obstacles.',
  },
};

function objectiveChanges(entity: RawEntity, changes: ChangelogFieldChange[]) {
  const id = baselineId(entity.id);
  const notes = entity.source === 'community' && ['CE-01', 'Community', 'Community01'].includes(asString(entity.item.release))
    ? CE01_OBJECTIVES[id] : undefined;
  const order = ['setup', 'special_rule', 'end_of_round', 'end_of_game', 'victory_tokens_points'];
  return changes.filter(({ path, before, after }) => {
    if (path === 'obstacles' && before.split(', ').sort().join() === after.split(', ').sort().join()) return false;
    if (notes && id === 'targeting-beacons' && changes.some(change => change.path === 'setup')) {
      if (path === 'objective_tokens_count' && before === '4' && after === '2') return false;
      if (path === 'objective_tokens_type' && after === 'None') return false;
    }
    return true;
  }).map(change => {
    const summary = notes?.[change.path];
    return summary ? { ...change, summary } : change;
  }).sort((a, b) => orderIndex(a.path, order) - orderIndex(b.path, order));
}

function compareGameplay(beforeItem: JsonObject, entity: RawEntity): ChangelogFieldChange[] {
  const afterItem = entity.item;
  const before = flattenGameplay(sanitizeGameplayValue(beforeItem) || {});
  const after = flattenGameplay(sanitizeGameplayValue(afterItem) || {});
  // Ignore wording-only corrections while preserving any other ability edits.
  const ability = before.get('ability');
  if (typeof ability === 'string') {
    let text = ability;
    if (entity.id === 'luminara-unduli-delta-7-aethersprite-squadron-errata-community') {
      text = text.replace('attacking a non-unique friendly', 'attacking an non-unique, friendly');
    }
    if (entity.id === 'general-grievous-belbullab-22-starfighter-squadron-errata-community') {
      text = text.replace('adds 1 damage to the total.', 'adds 1 damage to the damage total.');
    }
    if (entity.id === 'luke-skywalker-x-wing-squadron-errata-arc' && entity.item.release === 'ARC01') {
      text = text.replace(/^While attacking a ship,/, 'When attacking a ship,');
    }
    // The modification flag already reports the removal of this printed line.
    if (before.get('modification') === true && after.get('modification') === false) {
      text = text.replace(/^[ \t]*[*_]*Modification\.?[*_]*\.?[ \t]*$/m, '');
    }
    if (comparableText(text) === comparableText(asString(after.get('ability')))) {
      before.set('ability', after.get('ability'));
    }
  }
  groupCommandTokens(before);
  groupCommandTokens(after);
  const paths = [...new Set([...before.keys(), ...after.keys()])].sort();
  const changes: ChangelogFieldChange[] = [];

  for (const path of paths) {
    if (path === 'points') continue;
    if (path === 'objective_tokens_type' && !after.has(path) && !after.get('objective_tokens')) continue;
    if (path === 'victory_tokens' && Number(after.get('victory_tokens_points')) > 0 && !before.get('victory_tokens')) continue;
    const beforeValue = before.get(path);
    const afterValue = after.get(path);
    if (JSON.stringify(beforeValue) === JSON.stringify(afterValue)) continue;
    if (path.startsWith('abilities.') && !beforeValue && !afterValue) continue;
    if (typeof beforeValue === 'string' && typeof afterValue === 'string' &&
        comparableText(beforeValue) === comparableText(afterValue)) continue;
    const formattedBefore = formatValue(path, beforeValue);
    const formattedAfter = formatValue(path, afterValue);
    changes.push({
      path,
      label: fieldLabel(path),
      before: formattedBefore,
      after: formattedAfter,
      longForm: formattedBefore.length + formattedAfter.length > 150 || /ability|rule|setup|end_of/.test(path),
      summary: summarizeFieldChange(path, fieldLabel(path), formattedBefore, formattedAfter),
    });
  }

  return entity.entityType === 'objective' ? objectiveChanges(entity, changes) : changes;
}

function numericPoints(item: JsonObject): number | undefined {
  return typeof item.points === 'number' ? item.points : undefined;
}

function categoryFor(entity: RawEntity): { id: string; title: string } {
  if (entity.entityType === 'ship') return { id: 'ships', title: 'Ships' };
  if (entity.entityType === 'squadron') return { id: 'squadrons', title: 'Squadrons' };
  const type = asString(entity.item.type) || entity.entityType;
  if (entity.entityType === 'objective') {
    return { id: type, title: `${humanize(type)} Objectives` };
  }
  return { id: type, title: UPGRADE_TYPE_LABELS[type] || humanize(type) };
}

function sectionFor(entity: RawEntity): { id: string; title: string; faction?: string } {
  if (entity.entityType === 'objective') return { id: 'objectives', title: 'Objectives' };
  if (entity.entityType === 'upgrade' && entity.factions.length !== 1) {
    return { id: 'upgrade-cards', title: 'Upgrade Cards' };
  }
  const faction = entity.factions[0];
  if (!faction) return { id: 'upgrade-cards', title: 'Upgrade Cards' };
  return { id: faction, title: FACTION_LABELS[faction] || humanize(faction), faction };
}

function orderIndex(value: string, order: string[]): number {
  const index = order.indexOf(value);
  return index === -1 ? order.length : index;
}

// The Legacy API retained beta labels after publication. These correspond to
// the release rosters in armadacommunity/data/releases.json and its timeline.
const PRIOR_RELEASES = [
  { id: 'legacy-wave-0', title: 'Legacy Wave 0', date: '2025-06-01', labels: ['Wave 0 Legacy', 'Legacy Wave 0 Beta', 'Legacy Wave 0'] },
  { id: 'arc01', title: 'ARC01', date: '2025-08-01', labels: ['ARC01'] },
  { id: 'halloween', title: 'Legacy Halloween Squadrons', date: '2025-10-31', labels: ['Legacy'] },
  { id: 'arc02', title: 'ARC02', date: '2025-12-16', labels: ['ARC02'] },
  { id: 'legacy-wave-1', title: 'Legacy Wave 1', date: '2026-01-01', labels: ['Legacy Beta', 'Legacy Wave 1'] },
];

function priorRelease(entity: RawEntity) {
  const label = asString(entity.item.release).trim();
  return PRIOR_RELEASES.find(release => release.labels.includes(label) &&
    (entity.source === 'arc' ? release.id.startsWith('arc') : entity.source === 'legacy'));
}

// Three ship IDs changed in the Community merge.
function cardKey(entity: RawEntity) {
  const id = baselineId(entity.id)
    .replace(/^arquitens-class-(assault|escort)-cruiser-republic$/, 'arquitens-class-$1-cruiser')
    .replace('venator-class-star-destroyer-imperator-refit', 'venator-star-destroyer-imperator-refit');
  return entity.entityType + ':' + id;
}

// the-isb-api baaacd1c7 updated both printed cards on Jan 14. The Legacy
// endpoints now serve only the revised cards. Restore the two original fields
// from the preceding printings for Wave 0, then replay the API versions.
const WAVE_ZERO_ORIGINALS: Record<string, JsonObject> = {
  'r2-d2-twilight-legacy': {
    ability: 'During your activation, you may choose a ship at distance 1-2 with at least 1 command token. If you do, that ship must choose and discard a command token, then a friendly ship at distance 1-2 of you may gain a command token of any type.',
  },
  'dgs-047-hmp-droid-gunship-legacy': {
    points: 20,
    ability: 'During your activation, instead of attacking you may perform an attack against each enemy ship at distance 1-2. These attacks ignore engagement.',
  },
};

const CE01_POINTS_ONLY = new Set([
  'arquitens-class-assault-cruiser-community',
  'arquitens-class-escort-cruiser-community',
  'venator-star-destroyer-imperator-refit-community',
  'munificent-class-command-frigate-community',
  'pinnace-class-corsair-community',
  'pinnace-class-corvette-community',
]);

const HIDDEN_CE01_ENTRIES = new Set([
  'general-draven-commander-errata-community',
  'luke-skywalker-x-wing-squadron-errata-community',
  'nautilian-title-community',
  'poggle-the-lesser-commander-community',
]);

// CE-01 printed reminder text from the-isb-api/templates/cards/keywords.json (communityText).
export const CE01_KEYWORDS = {
  screen: 'While you are defending, for each other friendly squadron at distance 1 of you that lacks SCREEN, up to 2, you gain DODGE 1.',
  strategic: 'During your activation, instead of attacking, you may choose 1 objective token at distance 1 of you, and move that token so that it is at distance 1 of you.',
};

export function buildCommunityChangelog(payloads: ChangelogPayloads): CommunityChangelog {
  const community = flattenSource('community', payloads.community);
  const core = flattenSource('core', payloads.core);
  const historical = [
    ...flattenSource('arc', payloads.arc),
    ...flattenSource('legacy', payloads.legacy),
  ];
  // CE-01 changed these keyword definitions without changing the ability flags.
  const keywordUpdates = new Map<string, string[]>();
  const releases: ChangelogRelease[] = [];
  const previous = new Map<string, RawEntity>();
  function appendRelease(info: { id: string; title: string; date?: string }, cards: RawEntity[]) {
    const isLaunch = info.title === 'CE-01';
    const visible = isLaunch ? cards.filter(card => !HIDDEN_CE01_ENTRIES.has(card.id)) : cards;
    const group = buildGroup(visible, core, [], previous, isLaunch ? keywordUpdates : undefined, info.title);
    // Hidden wording corrections still serve as baselines for later releases.
    for (const card of cards) previous.set(cardKey(card), card);
    if (group.summary.total) releases.unshift({ ...info, ...group });
  }

  for (const { id, title, date } of PRIOR_RELEASES) {
    const cards = historical.filter(card => priorRelease(card)?.id === id);
    appendRelease({ id, title, date }, cards.map(card => {
      const original = WAVE_ZERO_ORIGINALS[card.id];
      return original ? { ...card, item: { ...card.item, ...original } } : card;
    }));
  }
  appendRelease(
    { id: 'legacy-hotfix', title: 'Legacy Hotfix', date: '2026-01-14' },
    historical.filter(card => priorRelease(card)?.id === 'legacy-wave-0' && WAVE_ZERO_ORIGINALS[card.id]),
  );
  const byLabel = new Map<string, RawEntity[]>();
  function register(label: string, card: RawEntity) {
    const cards = byLabel.get(label) ?? [];
    cards.push(card);
    byLabel.set(label, cards);
  }
  for (const card of community) {
    const release = asString(card.item.release).trim() || 'Unversioned';
    const current = ['Community', 'Community01'].includes(release) ? 'CE-01' : release;
    // Points-only revisions retain their earlier costs on the current API card.
    for (const [label, points] of Object.entries(asObject(card.item.pointsHistory))) {
      if (label !== current && typeof points === 'number') {
        register(label, { ...card, item: { ...card.item, points } });
      }
    }
    register(current, card);
  }
  for (const card of byLabel.get('CE-01') ?? []) {
    if (card.entityType !== 'squadron') continue;
    const abilities = asObject(card.item.abilities);
    const updates = Object.keys(CE01_KEYWORDS).filter(key => abilities[key]);
    if (updates.length) keywordUpdates.set(cardKey(card), updates);
  }
  const overall = buildGroup(community, core, historical, undefined, keywordUpdates);
  for (const title of [...byLabel.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    appendRelease({ id: 'release-' + encodeURIComponent(title), title }, byLabel.get(title)!);
  }
  return { ...overall, releases, lastModified: payloads.lastModified, warnings: payloads.warnings || [] };
}

function buildGroup(
  cards: RawEntity[],
  core: RawEntity[],
  historical: RawEntity[],
  previous?: Map<string, RawEntity>,
  keywordUpdates?: Map<string, string[]>,
  releaseTitle?: string,
): ChangelogGroup {
  const entriesWithGrouping: Array<{
    entry: ChangelogEntry;
    section: ReturnType<typeof sectionFor>;
    category: ReturnType<typeof categoryFor>;
  }> = [];

  let inheritedRulings = 0;
  let missingBaselines = 0;

  for (const rawEntity of cards) {
    const enriched = enrichRulings(rawEntity, historical);
    const entity = enriched.entity;
    const prior = previous?.get(cardKey(entity));
    const markedErrata = entity.id.includes('-errata-');
    const original = markedErrata ? findBaseline(entity, core, historical) : undefined;
    // A Legacy original (e.g. Ki-Adi-Mundi) is new relative to FFG/AMG.
    const introducedAfterCore = original && priorRelease(original);
    const baseline = prior ?? (introducedAfterCore ? undefined : original);
    const isErrata = Boolean(prior) || (markedErrata && !introducedAfterCore);
    if (isErrata && !baseline) missingBaselines += 1;

    const beforePoints = baseline ? numericPoints(baseline.item) : undefined;
    const afterPoints = numericPoints(entity.item);
    const pointChange = beforePoints !== undefined && afterPoints !== undefined && beforePoints !== afterPoints
      ? {
          before: beforePoints,
          after: afterPoints,
          direction: afterPoints > beforePoints ? 'increase' as const : 'decrease' as const,
        }
      : undefined;
    const rules = Array.isArray(entity.item.rules) ? entity.item.rules : [];
    const entry: ChangelogEntry = {
      id: entity.id,
      entityType: entity.entityType,
      name: entity.name || humanize(entity.id),
      squadron: aceSquadron(entity),
      factions: entity.factions,
      status: isErrata ? 'changed' : 'added',
      points: afterPoints,
      pointChange,
      changes: baseline && !(releaseTitle === 'CE-01' && CE01_POINTS_ONLY.has(entity.id))
        ? compareGameplay(baseline.item, entity) : [],
      keywordUpdates: (keywordUpdates?.get(cardKey(entity)) ?? [])
        .filter(key => asObject(entity.item.abilities)[key])
        .map(key => previous
          ? `Updated the “${keywordLabel(key)}” keyword.`
          : `CE-01 updated the “${keywordLabel(key)}” keyword.`),
      additionDetails: isErrata ? [] : additionDetails(entity),
      rulingCount: rules.length,
      inheritedRulingCount: enriched.inherited,
      baselineFound: !isErrata || Boolean(baseline),
    };
    if (baseline && !pointChange && !entry.changes.length && !entry.keywordUpdates.length) continue;
    inheritedRulings += enriched.inherited;
    entriesWithGrouping.push({
      entry,
      section: sectionFor(entity),
      category: categoryFor(entity),
    });
  }

  const sectionMap = new Map<string, ChangelogSection>();
  for (const grouped of entriesWithGrouping) {
    let section = sectionMap.get(grouped.section.id);
    if (!section) {
      section = { ...grouped.section, categories: [] };
      sectionMap.set(grouped.section.id, section);
    }
    let category = section.categories.find((candidate) => candidate.id === grouped.category.id);
    if (!category) {
      category = { ...grouped.category, entries: [] };
      section.categories.push(category);
    }
    category.entries.push(grouped.entry);
  }

  const sections = [...sectionMap.values()]
    .sort((a, b) => orderIndex(a.id, SECTION_ORDER) - orderIndex(b.id, SECTION_ORDER) || a.title.localeCompare(b.title));
  for (const section of sections) {
    section.categories.sort((a, b) =>
      orderIndex(a.id, CATEGORY_ORDER) - orderIndex(b.id, CATEGORY_ORDER) || a.title.localeCompare(b.title)
    );
    for (const category of section.categories) {
      category.entries.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  const entries = entriesWithGrouping.map(({ entry }) => entry);
  const summary: ChangelogSummary = {
    total: entries.length,
    added: entries.filter((entry) => entry.status === 'added').length,
    changed: entries.filter((entry) => entry.status === 'changed').length,
    pointChanges: entries.filter((entry) => Boolean(entry.pointChange)).length,
    rulesChanges: entries.filter((entry) => entry.changes.some((change) => change.longForm)).length,
    inheritedRulings,
    missingBaselines,
  };

  return { sections, summary };
}

async function fetchEndpoint(path: string): Promise<{ data: JsonObject; warning?: string }> {
  const primary = process.env.NEXT_PUBLIC_PRIMARY_API_URL || 'https://api.swarmada.wiki';
  const backup = process.env.NEXT_PUBLIC_BACKUP_API_URL || 'https://api-backup.swarmada.wiki';
  const bases = [...new Set([primary, backup])];
  let lastError = 'unknown error';

  for (const base of bases) {
    try {
      const response = await fetch(`${base.replace(/\/$/, '')}${path}`, {
        cache: 'force-cache',
        next: { tags: [CARD_CATALOG_TAG] },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) {
        lastError = `${response.status} ${response.statusText}`;
        continue;
      }
      return { data: asObject(await response.json()) };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }

  return { data: {}, warning: `${path}: ${lastError}` };
}

function payloadRecord(payload: JsonObject, key: keyof SourcePayloads): JsonObject {
  return asObject(payload[key]);
}

export async function fetchCommunityChangelog(): Promise<CommunityChangelog> {
  const sourcePaths = {
    community: {
      ships: '/community/ships',
      squadrons: '/community/squadrons',
      upgrades: '/community/upgrades',
      objectives: '/community/objectives',
    },
    core: {
      ships: '/ships',
      squadrons: '/squadrons',
      upgrades: '/upgrades',
      objectives: '/objectives',
    },
    arc: {
      ships: '/arc/ships',
      squadrons: '/arc/squadrons',
      upgrades: '/arc/upgrades',
      objectives: '/arc/objectives',
    },
    legacy: {
      ships: '/legacy/ships',
      squadrons: '/legacy/squadrons',
      upgrades: '/legacy/upgrades',
      objectives: '',
    },
  } as const;

  const requests: Array<{
    source: keyof typeof sourcePaths;
    type: keyof SourcePayloads;
    path: string;
  }> = [];
  for (const [source, paths] of Object.entries(sourcePaths) as Array<[
    keyof typeof sourcePaths,
    (typeof sourcePaths)[keyof typeof sourcePaths],
  ]>) {
    for (const [type, path] of Object.entries(paths) as Array<[keyof SourcePayloads, string]>) {
      if (path) requests.push({ source, type, path });
    }
  }

  const [responses, manifestResponse] = await Promise.all([
    Promise.all(requests.map(async (request) => ({ ...request, ...(await fetchEndpoint(request.path)) }))),
    fetchEndpoint('/lastModified'),
  ]);
  const assembled: Record<keyof typeof sourcePaths, SourcePayloads> = {
    community: { ...EMPTY_SOURCE },
    core: { ...EMPTY_SOURCE },
    arc: { ...EMPTY_SOURCE },
    legacy: { ...EMPTY_SOURCE },
  };
  const warnings: string[] = [];

  for (const response of responses) {
    assembled[response.source][response.type] = payloadRecord(response.data, response.type);
    if (response.warning) warnings.push(response.warning);
  }
  if (manifestResponse.warning) warnings.push(manifestResponse.warning);

  const manifestFiles = asObject(manifestResponse.data.files);
  const communityDates = ['community-ships', 'community-squadrons', 'community-upgrades', 'community-objectives']
    .map((key) => asString(asObject(manifestFiles[key]).lastModified))
    .filter(Boolean)
    .sort();

  return buildCommunityChangelog({
    ...assembled,
    lastModified: communityDates.at(-1),
    warnings,
  });
}
