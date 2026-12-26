import Link from 'next/link';
import { renderInline } from '@/components/rulings/RulingText';
import Image from 'next/image';
import {
  fetchCommunityChangelog,
  type ChangelogEntry,
  type ChangelogSection,
  type ChangelogSummary,
} from '@/lib/changelog';
import { ChangelogTabs } from './ChangelogTabs';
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

const textContext = { linkIndex: new Map() };

function ChangeEntry({ entry }: { entry: ChangelogEntry }) {
  const details = entry.changes.map((change) => change.summary);
  if (entry.status === 'added') details.unshift(...entry.additionDetails);
  if (!entry.baselineFound) details.push('Original version unavailable for comparison.');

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
      {details.length > 0 && (
        <ul className={styles.details}>
          {details.map((detail, index) => <li key={`${entry.id}-${index}`}>{renderInline(detail, textContext)}</li>)}
        </ul>
      )}
      {textChanges.length > 0 && (
        <details className={styles.compare}>
          <summary>Compare wording</summary>
          {textChanges.map(change => (
            <div key={change.path}>
              <strong>{change.label}</strong>
              <p><b>Before</b> {renderInline(change.before, textContext)}</p>
              <p><b>After</b> {renderInline(change.after, textContext)}</p>
            </div>
          ))}
        </details>
      )}
    </article>
  );
}

function ChangeSection({ section, versioned }: { section: ChangelogSection; versioned: boolean }) {
  const Heading = versioned ? 'h3' : 'h2';
  const Category = versioned ? 'h4' : 'h3';
  return (
    <section className={styles.section} id={versioned ? undefined : section.id}>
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
  return (
    <p className={styles.counts}>
      {summary.added} new · {summary.changed} revised · {summary.pointChanges} points {summary.pointChanges === 1 ? 'change' : 'changes'}
    </p>
  );
}

export async function CommunityChanges({ versioned }: { versioned: boolean }) {
  const { sections, summary, releases, lastModified, warnings } = await fetchCommunityChangelog();
  const groups = versioned ? releases : [{ id: 'overall', title: 'Overall', sections, summary, date: undefined }];

  return (
    <main className={styles.root}>
      <article className={styles.page}>
        <header className={styles.masthead}>
          <Image className={styles.mastheadLogo} src="/community-logo-splash.svg"
            alt="Armada Community Edition" width={1597} height={637} priority />
          <h1 className={styles.title}>Changelog</h1>
          {lastModified && <p className={styles.version}>Updated {formatDate(lastModified)}</p>}
          <ChangelogTabs active="community" />
          <nav className={styles.views} aria-label="Community Edition views">
            <Link href="/changelog" aria-current={!versioned ? 'page' : undefined}>Overall</Link>
            <Link href="/changelog/versioned" aria-current={versioned ? 'page' : undefined}>Versioned</Link>
          </nav>
          <p>{versioned
            ? 'Each release shows new cards and changes from the previous version of each card.'
            : 'Current Community Edition cards compared with the final FFG and AMG card set.'}</p>
          {warnings.length > 0 && <p role="status">Some card data is unavailable. Comparisons may be incomplete.</p>}
          {groups.some(group => group.summary.total) ? (
            <nav className={styles.jump} aria-label={versioned ? 'Jump to release' : 'Jump to section'}>
              {(versioned ? releases : sections).map(item => (
                <a key={item.id} href={'#' + encodeURIComponent(item.id)}>{item.title}</a>
              ))}
            </nav>
          ) : <p>Card data is temporarily unavailable.</p>}
        </header>
        {groups.map(group => (
          <section key={group.id} id={group.id} className={styles.group}>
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
