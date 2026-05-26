import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../../../lib/api';
import { requestPasswordReset } from '../api';
import { AuthFormCard } from '../components/AuthFormCard/AuthFormCard';
import styles from '../components/AuthFormCard/AuthFormCard.module.css';

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await requestPasswordReset({ email });
      navigate(`/auth/check-email?email=${encodeURIComponent(email)}`);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('forgotPassword.error')));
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
          placeholder: t('forgotPassword.email'),
          type: 'email',
          value: email,
          autoComplete: 'email',
        },
      ]}
      footer={
        <Link className={`${styles.secondaryLink} ${styles.cancelLink}`} to="/auth/login">
          {t('forgotPassword.cancel')}
        </Link>
      }
      hideLabels
      isSubmitting={isSubmitting}
      onFieldChange={(_, value) => setEmail(value)}
      onSubmit={handleSubmit}
      submitLabel={t('forgotPassword.submit')}
      subtitle={t('forgotPassword.subtitle')}
      title={t('forgotPassword.title')}
    />
  );
}
