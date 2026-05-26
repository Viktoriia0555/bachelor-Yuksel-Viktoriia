import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../../../lib/api';
import { setAuthToken, setStoredUserName } from '../../../lib/auth';
import { register } from '../api';
import { AuthFormCard } from '../components/AuthFormCard/AuthFormCard';
import styles from '../components/AuthFormCard/AuthFormCard.module.css';

export function RegisterPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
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
      const response = await register(form);
      setAuthToken(response.token);
      setStoredUserName(form.name);
      navigate(response.isOnboarded ? '/' : '/auth/onboarding/goal');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('register.error')));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      errorMessage={errorMessage}
      fields={[
        {
          name: 'name',
          placeholder: t('register.name'),
          value: form.name,
          autoComplete: 'name',
        },
        {
          name: 'email',
          placeholder: t('register.email'),
          type: 'email',
          value: form.email,
          autoComplete: 'email',
        },
        {
          name: 'password',
          placeholder: t('register.password'),
          type: 'password',
          value: form.password,
          autoComplete: 'new-password',
        },
      ]}
      footer={
        <p className={styles.mutedText}>
          {t('register.hasAccount')}{' '}
          <Link className={styles.link} to="/auth/login">
            {t('register.signIn')}
          </Link>
        </p>
      }
      hideLabels
      isSubmitting={isSubmitting}
      onFieldChange={handleFieldChange}
      onSubmit={handleSubmit}
      submitLabel={t('register.submit')}
      subtitle={t('register.subtitle')}
      title={t('register.title')}
    />
  );
}
