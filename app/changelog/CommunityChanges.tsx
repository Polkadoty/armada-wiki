import { compareWording } from '@/lib/wording';
import Link from 'next/link';
import { renderInline } from '@/components/rulings/RulingText';
import {
  CE01_KEYWORDS,
  fetchCommunityChangelog,
  type ChangelogEntry,
  type ChangelogSection,
  type ChangelogSummary,
} from '@/lib/changelog';
import { JumpTo } from './JumpTo';
import styles from './changelog.module.css';

function formatDate(value?: string): string {
  if (!value) return 'Current Edition';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function CommunityMark() {
  return (
    <span title="Community content">
      <span className={styles.communityMark} aria-hidden="true" />
      <span className="sr-only">Community content</span>
    </span>
  );
}

function PointText({ entry }: { entry: ChangelogEntry }) {
  if (entry.pointChange) {
    const color = entry.pointChange.direction === 'increase' ? '#ef3e36' : '#1680aa';
    return (
      <span className="whitespace-nowrap">
        Points {entry.pointChange.before} to{' '}
        <span style={{ color }}>{entry.pointChange.after}</span>
      </span>
    );
  }
  if (entry.points !== undefined) return <span className="whitespace-nowrap">Points {entry.points}</span>;
  if (entry.status === 'changed') return <span className="whitespace-nowrap text-[#24408f]">Errata</span>;
  return null;
}

const textContext = { linkIndex: new Map(), mixedCaseSquadronKeywords: true };
const keywordSection = { id: 'keyword-updates', title: 'Keyword updates' };

function KeywordUpdates({ versioned }: { versioned: boolean }) {
  const Heading = versioned ? 'h3' : 'h2';
  const Keyword = versioned ? 'h4' : 'h3';
  return (
    <section id={keywordSection.id} tabIndex={-1} className={`${styles.section} ${styles.keywords}`}>
      <Heading className={styles.sectionHeader}>
        {!versioned && 'CE-01 '}{keywordSection.title}
      </Heading>
      {Object.entries(CE01_KEYWORDS).map(([key, text]) => (
        <div key={key}>
          <Keyword>
            <span aria-hidden="true">{renderInline(`:${key}:`, textContext)}</span>{' '}
            {renderInline(key, textContext)}
          </Keyword>
          <p>{renderInline(text, textContext)}</p>
        </div>
      ))}
    </section>
  );
}

function ChangeEntry({ entry }: { entry: ChangelogEntry }) {
  const details = entry.changes.map(change => {
    if (entry.entityType !== 'objective') return change.summary;
    const label = change.path === 'victory_tokens_points' ? 'Scoring' : change.label;
    return change.longForm || change.path === 'victory_tokens_points'
      ? `**${label}** · ${change.summary}` : change.summary;
  });
  const additions = [...entry.additionDetails];
  const keywords = entry.squadron && additions[0]?.startsWith('Keywords: ')
    ? additions.shift()?.slice('Keywords: '.length) : undefined;
  if (entry.status === 'added') details.unshift(...additions);
  if (!entry.baselineFound) details.push('No earlier version is available for comparison.');

  const textChanges = entry.changes.filter(change => change.longForm);
  return (
    <article className={styles.entry}>
      <div className={styles.entryLine}>
        <span className="min-w-0">
          {entry.name} <CommunityMark />
          {entry.status === 'added' && <span className={styles.new}>New</span>}
        </span>
        <span className={styles.leader} aria-hidden="true" />
        <PointText entry={entry} />
      </div>
      {(entry.squadron || details.length > 0 || entry.keywordUpdates.length > 0) && (
        <ul className={styles.details}>
          {entry.squadron && (
            <li className={styles.squadron}>
              {entry.squadron.silhouette && (
                <span
                  aria-hidden="true"
                  className={styles.silhouette}
                  style={{ backgroundImage: `url("${entry.squadron.silhouette}")` }}
                />
              )}
              {entry.squadron.name}
              {keywords && (
                <>
                  <span className={styles.separator}>·</span>
                  {renderInline(keywords, textContext)}
                </>
              )}
            </li>
          )}
          {details.map((detail, index) => <li key={`${entry.id}-${index}`}>{renderInline(detail, textContext)}</li>)}
          {entry.keywordUpdates.map(update => (
            <li key={update}>
              <a className={styles.keywordLink} href={'#' + keywordSection.id}>{renderInline(update, textContext)}</a>
            </li>
          ))}
        </ul>
      )}
      {textChanges.length > 0 && (
        <details className={styles.compare}>
          <summary>Compare wording</summary>
          {textChanges.map(change => {
            const { old, current } = compareWording(change.before, change.after);
            return (
              <div key={change.path}>
                <strong>{change.label}</strong>
                <p className={styles.before}>
                  <b>Before</b>
                  {old.map(({ text, changed }, i) => changed
                    ? <del key={i}>{renderInline(text, textContext)}</del>
                    : renderInline(text, textContext, String(i)))}
                </p>
                <p className={styles.after}>
                  <b>After</b>
                  {current.map(({ text, changed }, i) => changed
                    ? <ins key={i}>{renderInline(text, textContext)}</ins>
                    : renderInline(text, textContext, String(i)))}
                </p>
              </div>
            );
          })}
        </details>
      )}
    </article>
  );
}

function ChangeSection({ section, versioned }: { section: ChangelogSection; versioned: boolean }) {
  const Heading = versioned ? 'h3' : 'h2';
  const Category = versioned ? 'h4' : 'h3';
  return (
    <section className={styles.section} id={versioned ? undefined : section.id} tabIndex={versioned ? undefined : -1}>
      <Heading className={styles.sectionHeader}>{section.title}</Heading>
      {section.categories.map((category) => (
        <div key={category.id} className={styles.category}>
          <Category className={styles.categoryTitle}>{category.title}</Category>
          {category.entries.map((entry) => (
            <ChangeEntry key={`${entry.entityType}-${entry.id}`} entry={entry} />
          ))}
        </div>
      ))}
    </section>
  );
}

function Counts({ summary }: { summary: ChangelogSummary }) {
  const { added, changed, pointChanges, rulesChanges } = summary;
  const parts = [
    added && `${added} new ${added === 1 ? 'card' : 'cards'}`,
    changed && (changed !== pointChanges || rulesChanges) && `${changed} revised`,
    pointChanges && `${pointChanges} ${pointChanges === 1 ? 'point change' : 'point changes'}`,
  ].filter(Boolean);
  return <p className={styles.counts}>{parts.join(' · ')}</p>;
}

export async function CommunityChanges({ versioned }: { versioned: boolean }) {
  const { sections, summary, releases, lastModified, warnings } = await fetchCommunityChangelog();
  const groups = versioned ? releases : [{ id: 'overall', title: 'Overall', sections, summary, date: undefined }];

  const hasData = groups.some(group => group.summary.total > 0);

  return (
    <main className={styles.root}>
      <article className={styles.page}>
        <header className={styles.masthead}>
          <h1 className={styles.title}><span>Community Edition</span> Changelog</h1>
          {lastModified && <p className={styles.version}>Updated {formatDate(lastModified)}</p>}
        </header>
        <nav className={styles.toolbar} aria-label="Community Edition changelog">
          <Link href="/changelog" aria-current={versioned ? 'page' : undefined}>By release</Link>
          <Link href="/changelog/overall" aria-current={!versioned ? 'page' : undefined}>Overall</Link>
          {hasData && (
            <JumpTo
              label={versioned ? 'Jump to release' : 'Jump to section'}
              targets={(versioned ? releases : [keywordSection, ...sections]).map(({ id, title }) => ({ id, title }))}
            />
          )}
        </nav>
        {!versioned && <p className={styles.note}>Current Community Edition cards compared with the last versions published by FFG and AMG.</p>}
        {warnings.length > 0 && <p className={styles.note} role="status">Some card data is unavailable. Comparisons may be incomplete.</p>}
        {!hasData && <p className={styles.note}>Card data is temporarily unavailable.</p>}
        {groups.map(group => (
          <section key={group.id} id={group.id} tabIndex={-1} className={styles.group}>
            {versioned && (
              <header className={styles.release}>
                <h2><a href={'#' + encodeURIComponent(group.id)}>{group.title}</a></h2>
                {group.title === 'CE-02' && <p>Winter 2026–27 Points Update</p>}
                {group.title === 'CE-01' && <p>Community Edition launch</p>}
                {group.date && <time dateTime={group.date}>{formatDate(group.date)}</time>}
              </header>
            )}
            <Counts summary={group.summary} />
            <div className={styles.pageColumns}>
              {(group.title === 'CE-01' || !versioned) && <KeywordUpdates versioned={versioned} />}
              {group.sections.map(section => (
                <ChangeSection key={section.id} section={section} versioned={versioned} />
              ))}
            </div>
          </section>
        ))}
      </article>
    </main>
  );
}
