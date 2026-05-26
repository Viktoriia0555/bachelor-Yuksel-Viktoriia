import type { PropsWithChildren, ReactNode } from 'react';
import styles from './SectionCard.module.css';

export interface SectionCardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
}

export function SectionCard({
  actions,
  children,
  description,
  title,
}: PropsWithChildren<SectionCardProps>) {
  return (
    <section className={styles.sectionCard}>
      {title || description || actions ? (
        <header className={styles.header}>
          <div className={styles.titleRow}>
            {title ? <h1 className={styles.title}>{title}</h1> : <span />}
            {actions}
          </div>
          {description ? <p className={styles.description}>{description}</p> : null}
        </header>
      ) : null}
      <div className={styles.content}>{children}</div>
    </section>
  );
}
