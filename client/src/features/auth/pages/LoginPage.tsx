import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../../../lib/api';
import { setAuthToken, setStoredUserName } from '../../../lib/auth';
import { login } from '../api';
import { AuthFormCard } from '../components/AuthFormCard/AuthFormCard';
import styles from '../components/AuthFormCard/AuthFormCard.module.css';

export function LoginPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleFieldChange(fieldName: string, value: string) {
    setForm((current) => ({ ...current, [fieldName]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await login(form);
      setAuthToken(response.token);
      setStoredUserName(response.user?.name ?? form.email.split('@')[0] ?? t('login.guest'));
      navigate(response.isOnboarded ? '/' : '/auth/onboarding/goal');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('login.error')));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      errorMessage={errorMessage}
      fields={[
        {
          name: 'email',
          placeholder: t('login.email'),
          type: 'email',
          value: form.email,
          autoComplete: 'email',
        },
        {
          name: 'password',
          placeholder: t('login.password'),
          type: 'password',
          value: form.password,
          autoComplete: 'current-password',
        },
      ]}
      footer={
        <>
          <p className={styles.mutedText}>
            {t('login.noAccount')}{' '}
            <Link className={styles.link} to="/auth/register">
              {t('login.signUp')}
            </Link>
          </p>
          <div className={styles.divider} />
          <Link className={styles.secondaryLink} to="/auth/forgot-password">
            {t('login.forgotPassword')}
          </Link>
        </>
      }
      hideLabels
      isSubmitting={isSubmitting}
      onFieldChange={handleFieldChange}
      onSubmit={handleSubmit}
      submitLabel={t('login.submit')}
      subtitle={t('login.subtitle')}
      title={t('login.title')}
    />
  );
}
