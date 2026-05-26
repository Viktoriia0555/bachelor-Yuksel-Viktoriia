import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import authCheckIcon from '../../../assets/auth_check.svg';
import styles from './PasswordStatusPage.module.css';

export function PasswordResetSuccessPage() {
  const { t } = useTranslation('auth');

  return (
    <section className={`${styles.page} ${styles.successPage}`} aria-labelledby="password-success-title">
      <img alt="" className={styles.successIcon} src={authCheckIcon} />

      <div className={styles.textBlock}>
        <h1 className={styles.title} id="password-success-title">
          {t('resetPassword.successTitle')}
        </h1>
        <p className={styles.description}>{t('resetPassword.successDescription')}</p>
      </div>

      <Link className={styles.actionButton} to="/auth/login">
        {t('checkEmail.button')}
      </Link>
    </section>
  );
}
