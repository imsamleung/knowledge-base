import type { ReactNode } from 'react';
import { useLanguage } from '../../useLibrary';
import styles from './figures.module.css';

export function Figure({
  label,
  choices,
  selected,
  choose,
  children,
}: {
  label: string;
  choices: readonly string[];
  selected: number;
  choose: (index: number) => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <figure data-skill-visual="" className={styles.figure} aria-label={label}>
      <figcaption className={styles.heading}>
        <strong>{label}</strong>
        <span>{t('Interactive example', '互動示例', '交互示例')}</span>
      </figcaption>
      <div role="group" aria-label={label} className={styles.choices}>
        {choices.map((choice, i) => (
          <button key={choice} type="button" aria-pressed={selected === i} onClick={() => choose(i)}>
            {choice}
          </button>
        ))}
      </div>
      {children}
    </figure>
  );
}

export function Reading({ headline, children }: { headline: string; children: ReactNode }) {
  return (
    <div role="status" aria-atomic="true" className={styles.reading}>
      <strong>{headline}</strong>
      <span>{children}</span>
    </div>
  );
}
