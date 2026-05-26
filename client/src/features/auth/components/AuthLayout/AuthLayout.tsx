import authBackground from '../../../../assets/auth_background.png';
import emailBackground from '../../../../assets/email_background.png';
import logo from '../../../../assets/logo.png';
import { Outlet, useLocation } from 'react-router-dom';
import styles from './AuthLayout.module.css';

export function AuthLayout() {
  const location = useLocation();
  const isIntroPage = location.pathname === '/auth/welcome' || location.pathname === '/auth/start';
  const isStatusPage = location.pathname === '/auth/check-email' || location.pathname === '/auth/reset-success';
  const isOnboardingPage = location.pathname.startsWith('/auth/onboarding/');
  const usesCard = !isIntroPage && !isStatusPage && !isOnboardingPage;
  const backgroundImage = location.pathname === '/auth/check-email' ? emailBackground : authBackground;

  return (
    <div
      className={[
        styles.authLayout,
        usesCard ? styles.authLayoutCard : '',
        isIntroPage ? styles.authLayoutIntro : '',
        isStatusPage ? styles.authLayoutStatus : '',
        isOnboardingPage ? styles.authLayoutOnboarding : '',
      ].join(' ')}
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <img alt="Rimenu" className={styles.logo} src={logo} />

      <main className={styles.content}>
        {usesCard ? (
          <div className={styles.card}>
            <Outlet />
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
