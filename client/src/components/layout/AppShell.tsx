import { Outlet, useLocation } from 'react-router-dom';
import { TopNav } from './TopNav';
import styles from './AppShell.module.css';

export function AppShell() {
  const location = useLocation();
  const hasWideContent =
    location.pathname === '/' ||
    location.pathname === '/my-menu' ||
    /^\/recipes\/[^/]+$/.test(location.pathname);

  return (
    <div className={styles.appShell}>
      <div className={styles.appShell__body}>
        <TopNav alignToWideContent={hasWideContent} />
        <main className={styles.appShell__main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
