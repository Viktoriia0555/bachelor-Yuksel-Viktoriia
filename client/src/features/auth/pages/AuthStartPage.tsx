import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { FeatureList } from './WelcomePage';
import styles from './OnboardingIntro.module.css';

export function AuthStartPage() {
  const { t } = useTranslation('auth');

  return (
    <section className={`${styles.page} ${styles.startPage}`} aria-labelledby="start-title">
      <div className={styles.startMain}>
        <div className={styles.heroHeader}>
          <h1 className={styles.title} id="start-title">
            {t('start.titleLineOne')}
            <br />
            {t('start.titleLineTwo')}
          </h1>
          <p className={styles.subtitle}>{t('start.subtitle')}</p>
        </div>

        <div className={styles.authActions}>
          <Link className={`${styles.actionButton} ${styles.secondaryButton}`} to="/auth/login">
            {t('start.login')}
          </Link>
          <Link className={`${styles.actionButton} ${styles.primaryButton}`} to="/auth/register">
            {t('start.register')}
          </Link>
        </div>
      </div>

      <FeatureList />
    </section>
  );
}
