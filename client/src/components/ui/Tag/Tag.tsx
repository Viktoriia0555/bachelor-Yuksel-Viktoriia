import type { HTMLAttributes, PropsWithChildren } from 'react';
import styles from './Tag.module.css';

type TagTone = 'accent' | 'success' | 'neutral';

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TagTone;
}

export function Tag({
  children,
  className,
  tone = 'accent',
  ...rest
}: PropsWithChildren<TagProps>) {
  const toneClassName = tone === 'accent' ? '' : styles[tone];
  const classNames = [styles.tag, toneClassName, className ?? ''].filter(Boolean).join(' ');

  return (
    <span className={classNames} {...rest}>
      {children}
    </span>
  );
}
