import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input } from '../../../../components/ui';
import styles from './AuthFormCard.module.css';

export interface AuthField {
  name: string;
  label?: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'password';
  value: string;
  autoComplete?: string;
}

interface AuthFormCardProps {
  title: string;
  subtitle: string;
  fields: AuthField[];
  submitLabel: string;
  errorMessage?: string | null;
  successMessage?: string | null;
  isSubmitting?: boolean;
  hideLabels?: boolean;
  onFieldChange: (fieldName: string, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  footer?: ReactNode;
}

export function AuthFormCard({
  errorMessage,
  fields,
  footer,
  hideLabels = false,
  isSubmitting = false,
  onFieldChange,
  onSubmit,
  submitLabel,
  successMessage,
  subtitle,
  title,
}: AuthFormCardProps) {
  const { t } = useTranslation('auth');
  const [visiblePasswordFields, setVisiblePasswordFields] = useState<Record<string, boolean>>({});

  function togglePasswordVisibility(fieldName: string) {
    setVisiblePasswordFields((current) => ({
      ...current,
      [fieldName]: !current[fieldName],
    }));
  }

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>

      <form className={styles.form} onSubmit={onSubmit}>
        {errorMessage ? <div className={styles.error}>{errorMessage}</div> : null}
        {successMessage ? <div className={styles.success}>{successMessage}</div> : null}

        <div className={styles.fieldset}>
          {fields.map((field) => {
            const isPassword = field.type === 'password';
            const inputType = isPassword && visiblePasswordFields[field.name] ? 'text' : field.type;

            return (
              <div className={isPassword ? styles.passwordField : styles.field} key={field.name}>
                <Input
                  autoComplete={field.autoComplete}
                  className={styles.input}
                  id={field.name}
                  label={hideLabels ? undefined : field.label}
                  onChange={(event) => onFieldChange(field.name, event.target.value)}
                  placeholder={field.placeholder ?? field.label}
                  required
                  type={inputType ?? 'text'}
                  value={field.value}
                />

                {isPassword ? (
                  <button
                    aria-label={
                      visiblePasswordFields[field.name] ? t('form.hidePassword') : t('form.showPassword')
                    }
                    className={styles.passwordToggle}
                    onClick={() => togglePasswordVisibility(field.name)}
                    type="button"
                  >
                    {visiblePasswordFields[field.name] ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <Button className={styles.submit} disabled={isSubmitting} fullWidth type="submit">
          {submitLabel}
        </Button>
      </form>

      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </>
  );
}
