import type { InputHTMLAttributes } from 'react';
import styles from './Input.module.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  message?: string;
}

export function Input({ className, id, label, message, ...rest }: InputProps) {
  const classNames = [styles.input, className ?? ''].filter(Boolean).join(' ');

  return (
    <label className={styles.inputWrapper} htmlFor={id}>
      {label ? <span className={styles.label}>{label}</span> : null}
      <input className={classNames} id={id} {...rest} />
      {message ? <span className={styles.message}>{message}</span> : null}
    </label>
  );
}
