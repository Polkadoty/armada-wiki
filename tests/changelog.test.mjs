import { compareWording } from '../lib/wording.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCommunityChangelog } from '../lib/changelog.ts';

const emptySource = () => ({ ships: {}, squadrons: {}, upgrades: {}, objectives: {} });

function allEntries(changelog) {
  return changelog.sections.flatMap((section) =>
    section.categories.flatMap((category) => category.entries)
  );
}

test('renders only Community entities while inheriting missing ARC rulings', () => {
  const community = emptySource();
  community.upgrades['admiral-example-commander-errata-community'] = {
    type: 'commander',
    faction: ['empire'],
    name: 'Admiral Example',
    points: 22,
    ability: 'New card text.',
    rules: [{ type: 'timing', source: 'ARC', date: '2026-01-01', version: '1.0', text: 'Existing ruling.' }],
  };

  const core = emptySource();
  core.upgrades['admiral-example-commander'] = {
    type: 'commander',
    faction: ['empire'],
    name: 'Admiral Example',
    points: 25,
    ability: 'Old card text.',
  };

  const arc = emptySource();
  arc.upgrades['admiral-example-commander-errata-arc'] = {
    type: 'commander',
    faction: ['empire'],
    name: 'Admiral Example',
    points: 22,
    ability: 'New card text.',
    rules: [
      { type: 'timing', source: 'ARC', date: '2026-01-01', version: '1.0', text: 'Existing ruling.' },
      { type: 'clarification', source: 'ARC', date: '2026-02-01', version: '1.1', text: 'Recovered ruling.' },
    ],
  };

  const changelog = buildCommunityChangelog({
    community,
    core,
    arc,
    legacy: emptySource(),
  });
  const entries = allEntries(changelog);

  assert.equal(entries.length, 1, 'ARC records must never become rendered entries');
  assert.equal(entries[0].id, 'admiral-example-commander-errata-community');
  assert.deepEqual(entries[0].pointChange, { before: 25, after: 22, direction: 'decrease' });
  assert.equal(entries[0].changes.find((change) => change.path === 'ability')?.after, 'New card text.');
  assert.equal(entries[0].inheritedRulingCount, 1);
  assert.equal(entries[0].rulingCount, 2);
  assert.equal(changelog.summary.inheritedRulings, 1);
});

test('uses a non-errata Legacy record as a baseline without rendering it', () => {
  const community = emptySource();
  community.upgrades['jedi-example-commander-errata-community'] = {
    type: 'commander',
    faction: ['republic'],
    name: 'Jedi Example',
    points: 27,
    ability: 'Same ability.',
  };

  const legacy = emptySource();
  legacy.upgrades['jedi-example-commander-legacy'] = {
    type: 'commander',
    faction: ['republic'],
    name: 'Jedi Example',
    points: 30,
    ability: 'Same ability.',
  };

  const changelog = buildCommunityChangelog({
    community,
    core: emptySource(),
    arc: emptySource(),
    legacy,
  });
  const entries = allEntries(changelog);

  assert.equal(entries.length, 1);
  assert.equal(entries[0].baselineFound, true);
  assert.deepEqual(entries[0].pointChange, { before: 30, after: 27, direction: 'decrease' });
  assert.equal(changelog.summary.missingBaselines, 0);
});

test('groups additions by faction and sends universal upgrades to Upgrade Cards', () => {
  const community = emptySource();
  community.squadrons['new-ace-community'] = {
    type: 'squadron',
    faction: 'rebel',
    name: 'X-wing Squadron',
    'ace-name': 'New Ace',
    silhouette: 'https://images.swarmada.wiki/images/x-wing-silhouette.svg',
    points: 18,
  };
  community.upgrades['universal-upgrade-community'] = {
    type: 'support-team',
    faction: [''],
    name: 'Universal Upgrade',
    points: 3,
  };

  const changelog = buildCommunityChangelog({
    community,
    core: emptySource(),
    arc: emptySource(),
    legacy: emptySource(),
  });

  for (const group of [changelog, changelog.releases[0]]) {
    const ace = allEntries(group).find(entry => entry.name === 'New Ace');
    assert.deepEqual(ace.squadron, {
      name: 'X-wing Squadron', silhouette: 'https://images.swarmada.wiki/images/x-wing-silhouette.svg',
    });
  }
  assert.equal(changelog.sections.find((section) => section.id === 'upgrade-cards')?.categories[0].entries[0].name, 'Universal Upgrade');
  assert.equal(changelog.summary.added, 2);
});

test('describes defense-token and squadron-keyword changes naturally', () => {
  const community = emptySource();
  community.squadrons['test-pilot-errata-community'] = {
    type: 'squadron',
    faction: 'rebel',
    name: 'Test Squadron',
    'ace-name': 'Test Pilot',
    points: 18,
    tokens: { def_brace: 1, def_scatter: 1 },
    abilities: { escort: false, rogue: true, dodge: 1, relay: 0, counter: 2, snipe: 3 },
  };

  const core = emptySource();
  core.squadrons['test-pilot'] = {
    type: 'squadron',
    faction: 'rebel',
    name: 'Test Squadron',
    'ace-name': 'Test Pilot',
    points: 18,
    tokens: { def_brace: 2, def_scatter: 0 },
    abilities: { escort: true, rogue: false, dodge: 0, relay: 2, counter: 1 },
  };

  const changelog = buildCommunityChangelog({
    community,
    core,
    arc: emptySource(),
    legacy: emptySource(),
  });
  const summaries = allEntries(changelog)[0].changes.map((change) => change.summary);

  assert.ok(summaries.includes('Loses 1 brace token.'));
  assert.ok(summaries.includes('Gains 1 scatter token.'));
  assert.ok(summaries.includes('Lost the “Escort” keyword.'));
  assert.ok(summaries.includes('Gained the “Rogue” keyword.'));
  assert.ok(summaries.includes('Gained the “Dodge” keyword.'));
  assert.ok(summaries.includes('Lost the “Relay 2” keyword.'));
  assert.ok(summaries.includes('Gained the “Snipe 3” keyword.'));
  assert.ok(summaries.includes('Counter changed from 1 to 2.'));
});

test('describes modification, objective scoring, and full card-text replacements', () => {
  const oldCardText = 'This is the original card wording with several clauses and timing instructions. '.repeat(4).trim();
  const newCardText = 'This is the complete replacement card wording with all of its new clauses and timing instructions. '.repeat(4).trim();
  const community = emptySource();
  community.upgrades['test-upgrade-errata-community'] = {
    type: 'offensive-retro',
    faction: [''],
    name: 'Test Upgrade',
    points: 3,
    modification: false,
    ability: newCardText,
  };
  community.objectives['test-objective-errata-community'] = {
    type: 'assault',
    name: 'Test Objective',
    victory_tokens: true,
  };

  const core = emptySource();
  core.upgrades['test-upgrade'] = {
    type: 'offensive-retro',
    faction: [''],
    name: 'Test Upgrade',
    points: 3,
    modification: true,
    ability: oldCardText,
  };
  core.objectives['test-objective'] = {
    type: 'assault',
    name: 'Test Objective',
    victory_tokens: false,
  };

  const changelog = buildCommunityChangelog({
    community,
    core,
    arc: emptySource(),
    legacy: emptySource(),
  });
  const changes = allEntries(changelog).flatMap((entry) => entry.changes);

  assert.equal(changes.find((change) => change.path === 'modification')?.summary, 'Loses Modification.');
  assert.equal(
    changes.find((change) => change.path === 'victory_tokens')?.summary,
    'Objective gains victory token scoring.'
  );
  assert.equal(
    changes.find((change) => change.path === 'ability')?.summary,
    `Updated card text: “${newCardText}”`
  );
});

test('summarizes newly added Community entities by type', () => {
  const community = emptySource();
  community.upgrades['new-upgrade-community'] = {
    type: 'officer',
    faction: ['rebel'],
    name: 'New Upgrade',
    points: 4,
    ability: 'Exhaust this card to resolve its **complete effect**.',
  };
  community.squadrons['new-squadron-community'] = {
    type: 'squadron',
    faction: 'rebel',
    name: 'New Squadron',
    points: 12,
    abilities: { bomber: true, counter: 2, rogue: false, 'ai-battery': 0 },
  };
  community.ships['new-chassis'] = {
    type: 'chassis',
    size: 'large',
    models: {
      'new-ship-community': {
        type: 'ship',
        faction: 'rebel',
        name: 'New Ship',
        points: 70,
      },
    },
  };

  const changelog = buildCommunityChangelog({
    community,
    core: emptySource(),
    arc: emptySource(),
    legacy: emptySource(),
  });
  const entries = allEntries(changelog);

  assert.deepEqual(
    entries.find((entry) => entry.name === 'New Upgrade')?.additionDetails,
    ['Card text: “Exhaust this card to resolve its complete effect.”']
  );
  assert.deepEqual(
    entries.find((entry) => entry.name === 'New Squadron')?.additionDetails,
    ['Keywords: Bomber, Counter 2.']
  );
  assert.deepEqual(
    entries.find((entry) => entry.name === 'New Ship')?.additionDetails,
    ['Ship size: Large.']
  );
});

test('distinguishes net changes from successive revisions and omits unchanged reprints', () => {
  const community = emptySource();
  const core = emptySource();
  const arc = emptySource();
  const card = { name: 'Commander', type: 'commander', points: 30 };
  core.upgrades.commander = card;
  arc.upgrades['commander-errata-arc'] = { ...card, release: 'ARC01', points: 25 };
  community.upgrades['commander-errata-community'] = { ...card, release: 'Community', points: 22 };
  arc.squadrons['ace-arc'] = { name: 'Ace', ability: 'You may move.', release: 'ARC02' };
  community.squadrons['ace-community'] = { name: 'Ace', ability: 'You **may** move.', release: 'Community' };

  const log = buildCommunityChangelog({ community, core, arc, legacy: emptySource() });
  assert.equal(log.summary.total, 2);
  assert.equal(allEntries(log).find(e => e.name === 'Commander').pointChange.before, 30);
  assert.deepEqual(log.releases.map(r => r.title), ['CE-01', 'ARC02', 'ARC01']);
  assert.equal(log.releases[0].summary.total, 1);
  assert.equal(allEntries(log.releases[0])[0].pointChange.before, 25);
  assert.equal(allEntries(log.releases[2])[0].pointChange.before, 30);

  community.upgrades['commander-errata-community'].points = 30;
  const reverted = buildCommunityChangelog({ community, core, arc, legacy: emptySource() });
  assert.equal(reverted.summary.changed, 0);
  assert.equal(allEntries(reverted.releases[0])[0].pointChange.after, 30);
});

test('replays Wave 0 and the January hotfix without mutating Legacy or double counting Community', () => {
  const legacy = emptySource();
  const community = emptySource();
  const dgs = { name: 'HMP', 'ace-name': 'DGS-047', ability: 'When you would activate, you may instead toggle.', points: 18 };
  const r2 = { name: 'Twilight', 'ace-name': 'R2-D2', ability: 'Choose a friendly ship.', points: 17 };
  legacy.squadrons['dgs-047-hmp-droid-gunship-legacy'] = { ...dgs, release: 'Legacy Wave 0 Beta' };
  legacy.squadrons['r2-d2-twilight-legacy'] = { ...r2, release: 'Wave 0 Legacy' };
  community.squadrons['dgs-047-hmp-droid-gunship-community'] = { ...dgs, release: 'Community' };
  community.squadrons['r2-d2-twilight-community'] = { ...r2, release: 'Community' };
  legacy.squadrons['shadow-legacy'] = { name: 'Shadow', release: 'Legacy' };
  legacy.upgrades['title-legacy'] = { name: 'Title', release: 'Legacy Beta' };
  const log = buildCommunityChangelog({ community, core: emptySource(), arc: emptySource(), legacy });
  assert.deepEqual(log.releases.map(r => r.id), ['legacy-hotfix', 'legacy-wave-1', 'halloween', 'legacy-wave-0']);
  assert.equal(log.summary.added, 2);
  const hotfix = allEntries(log.releases[0]);
  assert.equal(hotfix.length, 2);
  assert.deepEqual(hotfix.find(e => e.name === 'DGS-047').pointChange, { before: 20, after: 18, direction: 'decrease' });
  assert.match(hotfix.find(e => e.name === 'R2-D2').changes[0].before, /choose a ship/);
  assert.equal(legacy.squadrons['dgs-047-hmp-droid-gunship-legacy'].points, 18);
});

test('matches renamed ships and treats a revised Legacy original as new relative to core', () => {
  const legacy = emptySource();
  const community = emptySource();
  const model = { name: 'Arquitens', points: 48, release: 'Legacy Beta' };
  legacy.ships.cruiser = { models: { 'arquitens-class-assault-cruiser-republic-legacy': model } };
  community.ships.cruiser = { models: { 'arquitens-class-assault-cruiser-community': { ...model, points: 46, release: 'Community' } } };
  legacy.upgrades['jedi-legacy'] = { name: 'Jedi', points: 30, release: 'Wave 0 Legacy' };
  community.upgrades['jedi-errata-community'] = { name: 'Jedi', points: 27, release: 'Community01' };
  const log = buildCommunityChangelog({ community, core: emptySource(), legacy, arc: emptySource() });
  assert.equal(log.summary.added, 2);
  assert.equal(log.summary.pointChanges, 0);
  assert.deepEqual(log.releases.map(r => r.title), ['CE-01', 'Legacy Wave 1', 'Legacy Wave 0']);
  assert.deepEqual(allEntries(log.releases[0]).map(e => e.pointChange.before).sort(), [30, 48]);
});

test('CE-02 compares revised cards with CE-01 and newly changed cards with core', () => {
  const core = emptySource();
  const community = emptySource();
  core.upgrades.draven = { name: 'Draven', points: 20, ability: 'Original.' };
  core.upgrades.tarkin = { name: 'Tarkin', points: 28 };
  community.upgrades['draven-errata-community'] = {
    name: 'Draven', points: 26, ability: 'Revised.', release: 'CE-02', pointsHistory: { 'CE-01': 22 },
  };
  community.upgrades['tarkin-errata-community'] = { name: 'Tarkin', points: 24, release: 'CE-02' };
  community.upgrades['poggle-community'] = {
    name: 'Poggle', points: 23, release: 'CE-02', pointsHistory: { 'CE-01': 20 },
  };
  const log = buildCommunityChangelog({ community, core, arc: emptySource(), legacy: emptySource() });
  const [winter, launch] = log.releases;
  assert.deepEqual(log.releases.map(r => r.title), ['CE-02', 'CE-01']);
  assert.equal(winter.summary.pointChanges, 3);
  assert.ok(allEntries(winter).every(e => e.changes.length === 0));
  assert.equal(allEntries(winter).find(e => e.name === 'Draven').pointChange.before, 22);
  assert.equal(allEntries(launch).find(e => e.name === 'Draven').points, 22);
  assert.equal(allEntries(log).find(e => e.name === 'Draven').pointChange.before, 20);
  assert.equal(allEntries(log).find(e => e.name === 'Poggle').status, 'added');
});

test('CE-01 keyword updates include unchanged squadrons without leaking into other releases', () => {
  const core = emptySource();
  const community = emptySource();
  for (const key of ['screen', 'strategic', 'escort']) {
    const card = { type: 'squadron', faction: 'rebel', name: key, points: 12, abilities: { [key]: true } };
    core.squadrons[key] = card;
    community.squadrons[key + '-errata-community'] = {
      ...card, release: 'CE-02', points: 10, pointsHistory: { 'CE-01': 12 },
    };
  }
  const log = buildCommunityChangelog({ core, community, arc: emptySource(), legacy: emptySource() });
  const [winter, launch] = log.releases;
  assert.equal(launch.summary.changed, 2);
  assert.deepEqual(allEntries(launch).flatMap(e => e.keywordUpdates), [
    'Updated the “Screen” keyword.', 'Updated the “Strategic” keyword.',
  ]);
  assert.deepEqual(allEntries(log).flatMap(e => e.keywordUpdates), [
    'CE-01 updated the “Screen” keyword.', 'CE-01 updated the “Strategic” keyword.',
  ]);
  assert.deepEqual(allEntries(winter).flatMap(e => e.keywordUpdates), []);
});

test('wording comparisons preserve both versions and isolate edits around icons', () => {
  const before = 'Spend :nav: from his card to gain 1 token.';
  const after = 'Spend :nav: from this card to gain 2 tokens.';
  const { old, current } = compareWording(before, after);
  assert.equal(old.map(p => p.text).join(''), before);
  assert.equal(current.map(p => p.text).join(''), after);
  assert.deepEqual(old.filter(p => p.changed).map(p => p.text), ['his', '1', 'token']);
  assert.deepEqual(current.filter(p => p.changed).map(p => p.text), ['this', '2', 'tokens']);
});

test('command token changes combine icon and amount into one line per effect', () => {
  const core = emptySource();
  const community = emptySource();
  core.upgrades['test-team'] = {
    name: 'Test Team', type: 'support-team', start_command: { start_amount: 0 }, exhaust: { ready_amount: 0 },
  };
  community.upgrades['test-team-errata-community'] = {
    name: 'Test Team', type: 'support-team',
    start_command: { start_amount: 1, start_icon: ['nav'] },
    exhaust: { ready_amount: 1, ready_token: ['nav'] },
  };
  const log = buildCommunityChangelog({ core, community, arc: emptySource(), legacy: emptySource() });
  assert.deepEqual(allEntries(log)[0].changes.map(c => c.summary), [
    'Spend 1 navigate token to ready this card.', 'Starts with 1 navigate token.',
  ]);
});

test('hidden CE-01 entries still provide baselines for later releases', () => {
  const community = emptySource();
  const core = emptySource();
  core.upgrades['general-draven-commander'] = { name: 'General Draven', points: 22, ability: 'From his card.' };
  community.upgrades['general-draven-commander-errata-community'] = {
    name: 'General Draven', points: 26, ability: 'From this card.', release: 'CE-02', pointsHistory: { 'CE-01': 22 },
  };
  community.upgrades['other-community'] = { name: 'Other', release: 'CE-01' };
  const log = buildCommunityChangelog({ community, core, arc: emptySource(), legacy: emptySource() });
  const [winter, launch] = log.releases;
  assert.equal(launch.summary.total, 1);
  assert.deepEqual(allEntries(launch).map(entry => entry.name), ['Other']);
  const [draven] = allEntries(winter);
  assert.equal(draven.pointChange.before, 22);
  assert.deepEqual(draven.changes, []);
  assert.equal(log.summary.total, 2);
});

test('CE-01 shows only point changes for selected ships', () => {
  const community = emptySource();
  const legacy = emptySource();
  const core = emptySource();
  const ship = { name: 'Corsair', points: 40, release: 'Legacy Beta' };
  legacy.ships.pinnace = { shields: { rear: 2 }, models: {
    'pinnace-class-corsair-legacy': ship,
    'pinnace-class-corvette-legacy': { ...ship, name: 'Corvette' },
  } };
  community.ships.pinnace = { shields: { rear: 1 }, models: {
    'pinnace-class-corsair-community': { ...ship, release: 'CE-01' },
    'pinnace-class-corvette-community': { ...ship, name: 'Corvette', release: 'CE-01', points: 39 },
  } };
  const log = buildCommunityChangelog({ community, legacy, core, arc: emptySource() });
  const [launch] = log.releases;
  assert.equal(launch.title, 'CE-01');
  assert.equal(launch.summary.total, 1);
  const [corvette] = allEntries(launch);
  assert.equal(corvette.pointChange.after, 39);
  assert.deepEqual(corvette.changes, []);
});

test('omits cosmetic ability edits while keeping points, Screen and one Modification loss', () => {
  const core = emptySource();
  const community = emptySource();
  for (const [id, name, before, after, abilities] of [
    ['luminara-unduli-delta-7-aethersprite-squadron', 'Luminara', 'attacking a non-unique friendly', 'attacking an non-unique, friendly', {}],
    ['general-grievous-belbullab-22-starfighter-squadron', 'Grievous', 'adds 1 damage to the total.', 'adds 1 damage to the damage total.', { screen: true }],
  ]) {
    core.squadrons[id] = { name, ability: before, abilities, points: 23 };
    community.squadrons[id + '-errata-community'] = { name, ability: after, abilities, points: 20, release: 'CE-01' };
  }
  for (const [id, line] of [['flag-bridge', 'Modification'], ['phylon', '_Modification_. '], ['dual-turbolaser-turrets', '*Modification.*']]) {
    core.upgrades[id] = { name: id, ability: line + '\nEffect.', modification: true };
    community.upgrades[id + '-errata-community'] = { name: id, ability: 'Effect.', modification: false, release: 'CE-01' };
  }
  const log = buildCommunityChangelog({ core, community, legacy: emptySource(), arc: emptySource() });
  for (const group of [log, log.releases[0]]) {
    const entries = allEntries(group);
    assert.equal(group.summary.pointChanges, 2);
    assert.match(entries.find(e => e.name === 'Grievous').keywordUpdates[0], /Screen/);
    assert.deepEqual(entries.flatMap(e => e.changes.map(c => c.summary)), Array(3).fill('Loses Modification.'));
  }
});

test('ARC01 Luke retains the keyword changes without the timing word edit', () => {
  const core = emptySource();
  const arc = emptySource();
  const id = 'luke-skywalker-x-wing-squadron';
  core.squadrons[id] = { name: 'Luke', ability: 'While attacking a ship, ignore shields.', abilities: { escort: true } };
  arc.squadrons[id + '-errata-arc'] = {
    name: 'Luke', ability: 'When attacking a ship, ignore shields.', abilities: { rogue: true }, release: 'ARC01',
  };
  const log = buildCommunityChangelog({ core, arc, community: emptySource(), legacy: emptySource() });
  assert.deepEqual(allEntries(log.releases[0])[0].changes.map(c => c.path), ['abilities.escort', 'abilities.rogue']);
});

test('objective summaries follow play order and retain original wording for comparison', () => {
  const core = emptySource();
  const community = emptySource();
  const original = {
    name: 'Targeting Beacons', setup: 'Alternate placing 4 tokens.', obstacles: ['dust', 'debris'],
    objective_tokens: true, objective_tokens_count: 4, objective_tokens_type: 'objective', victory_tokens_points: 0,
  };
  core.objectives['targeting-beacons'] = original;
  community.objectives['targeting-beacons-errata-community'] = {
    ...original, release: 'CE-01', setup: 'The second player places 2 objective tokens in the setup area.',
    obstacles: ['debris', 'dust'], objective_tokens_count: 2, objective_tokens_type: undefined,
    special_rule: 'Cancel all attack dice to deal 1 faceup damage card.', victory_tokens_points: 15,
  };
  const log = buildCommunityChangelog({ core, community, arc: emptySource(), legacy: emptySource() });
  for (const group of [log, log.releases[0]]) {
    const [entry] = allEntries(group);
    assert.deepEqual(entry.changes.map(c => c.path), ['setup', 'special_rule', 'victory_tokens_points']);
    assert.equal(entry.changes[0].before, original.setup);
    assert.equal(entry.changes[0].after, community.objectives['targeting-beacons-errata-community'].setup);
    assert.match(entry.changes[0].summary, /previously alternated/);
    assert.match(entry.changes[2].summary, /15 points/);
  }
});
