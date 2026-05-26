import type { PropsWithChildren, SelectHTMLAttributes } from 'react';
import styles from './Select.module.css';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  message?: string;
}

export function Select({
  children,
  className,
  id,
  label,
  message,
  ...rest
}: PropsWithChildren<SelectProps>) {
  const classNames = [styles.select, className ?? ''].filter(Boolean).join(' ');

  return (
    <label className={styles.selectWrapper} htmlFor={id}>
      {label ? <span className={styles.label}>{label}</span> : null}
      <span className={styles.field}>
        <select className={classNames} id={id} {...rest}>
          {children}
        </select>
        <span aria-hidden="true" className={styles.caret}>
          ▼
        </span>
      </span>
      {message ? <span className={styles.message}>{message}</span> : null}
    </label>
  );
}
