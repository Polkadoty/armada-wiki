'use client';

import { ChevronDown } from 'lucide-react';
import styles from './changelog.module.css';

export function JumpTo({ label, targets }: {
  label: string;
  targets: { id: string; title: string }[];
}) {
  return (
    <label className={styles.jump}>
      {label}
      <ChevronDown size={16} aria-hidden />
      <select
        aria-label={label}
        defaultValue=""
        onChange={event => {
          const select = event.currentTarget;
          const target = document.getElementById(select.value);
          select.value = '';
          if (!target) return;
          window.location.hash = encodeURIComponent(target.id);
          target.focus({ preventScroll: true });
          target.scrollIntoView();
        }}
      >
        <option value="" disabled>{label}</option>
        {targets.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select>
    </label>
  );
}
