import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import calendarIcon from '../../../assets/сalendar.svg';
import filterIcon from '../../../assets/filter.svg';
import girlImage from '../../../assets/girl.png';
import lightBulbIcon from '../../../assets/light-bulb.svg';
import styles from './OnboardingIntro.module.css';

export function WelcomePage() {
  const { t } = useTranslation('auth');

  return (
    <section className={`${styles.page} ${styles.welcomePage}`} aria-labelledby="welcome-title">
      <img alt="" className={styles.girlImageMobile} src={girlImage} />

      <div className={styles.heroHeader}>
        <h1 className={styles.title} id="welcome-title">
          {t('welcome.title')}
        </h1>
        <p className={styles.subtitle}>{t('welcome.subtitle')}</p>
      </div>

      <div className={styles.welcomeGrid}>
        <div className={styles.welcomeCopy}>
          <p>{t('welcome.description')}</p>

          <Link className={`${styles.actionButton} ${styles.primaryButton} ${styles.largeButton}`} to="/auth/start">
            {t('welcome.start')}
          </Link>
        </div>

        <img alt="" className={styles.girlImageDesktop} src={girlImage} />
      </div>

      <FeatureList />

      <p className={styles.signInPrompt}>
        {t('welcome.hasAccount')}{' '}
        <Link className={styles.textLink} to="/auth/login">
          {t('welcome.signIn')}
        </Link>
      </p>
    </section>
  );
}

export function FeatureList() {
  const { t } = useTranslation('auth');
  const features = [
    {
      icon: filterIcon,
      label: t('welcome.features.smartFiltering'),
    },
    {
      icon: calendarIcon,
      label: t('welcome.features.weeklyPlanning'),
    },
    {
      icon: lightBulbIcon,
      label: t('welcome.features.aiSuggestions'),
    },
  ];

  return (
    <ul className={styles.features} aria-label={t('welcome.features.label')}>
      {features.map((feature) => (
        <li className={styles.feature} key={feature.label}>
          <img alt="" className={styles.featureIcon} src={feature.icon} />
          <span>{feature.label}</span>
        </li>
      ))}
    </ul>
  );
}
