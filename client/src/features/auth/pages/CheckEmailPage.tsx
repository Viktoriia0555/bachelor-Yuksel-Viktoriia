import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import styles from './PasswordStatusPage.module.css';

export function CheckEmailPage() {
  const { t } = useTranslation('auth');
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const resetPasswordPath = email
    ? `/auth/reset-password?email=${encodeURIComponent(email)}`
    : '/auth/forgot-password';

  return (
    <section className={`${styles.page} ${styles.checkEmailPage}`} aria-labelledby="check-email-title">
      <div className={styles.textBlock}>
        <h1 className={styles.title} id="check-email-title">
          {t('checkEmail.title')}
        </h1>
        <p className={styles.description}>{t('checkEmail.description')}</p>
      </div>

      <Link className={styles.actionButton} to={resetPasswordPath}>
        {t('checkEmail.button')}
      </Link>
    </section>
  );
}
