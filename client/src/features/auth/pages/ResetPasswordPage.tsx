import { type FormEvent, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../../../lib/api';
import { resetPassword } from '../api';
import { AuthFormCard } from '../components/AuthFormCard/AuthFormCard';
import styles from '../components/AuthFormCard/AuthFormCard.module.css';

export function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledEmail = searchParams.get('email') ?? '';
  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleFieldChange(fieldName: string, value: string) {
    setForm((current) => ({ ...current, [fieldName]: value }));
  }

  const fields = useMemo(
    () => [
      {
        name: 'newPassword',
        placeholder: t('resetPassword.newPassword'),
        type: 'password' as const,
        value: form.newPassword,
        autoComplete: 'new-password',
      },
      {
        name: 'confirmPassword',
        placeholder: t('resetPassword.confirmPassword'),
        type: 'password' as const,
        value: form.confirmPassword,
        autoComplete: 'new-password',
      },
    ],
    [form.confirmPassword, form.newPassword, t],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    if (form.newPassword !== form.confirmPassword) {
      setErrorMessage(t('resetPassword.passwordMismatch'));
      setIsSubmitting(false);
      return;
    }

    if (!prefilledEmail) {
      setErrorMessage(t('resetPassword.missingEmail'));
      setIsSubmitting(false);
      return;
    }

    try {
      await resetPassword({
        email: prefilledEmail,
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });
      navigate('/auth/reset-success');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('resetPassword.error')));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormCard
      errorMessage={errorMessage}
      fields={fields}
      footer={
        <Link className={`${styles.secondaryLink} ${styles.cancelLink}`} to="/auth/login">
          {t('resetPassword.cancel')}
        </Link>
      }
      hideLabels
      isSubmitting={isSubmitting}
      onFieldChange={handleFieldChange}
      onSubmit={handleSubmit}
      submitLabel={t('resetPassword.submit')}
      subtitle={t('resetPassword.subtitle')}
      title={t('resetPassword.title')}
    />
  );
}
