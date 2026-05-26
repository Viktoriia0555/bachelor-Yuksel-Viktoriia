import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useNavigate } from 'react-router-dom';
import checkIcon from '../../assets/Check.svg';
import downIcon from '../../assets/Down.svg';
import logo from '../../assets/logo.png';
import avatarIcon from '../../assets/nav_avatar.svg';
import calendarIcon from '../../assets/nav_calendar.svg';
import heartIcon from '../../assets/nav_heart.svg';
import homeIcon from '../../assets/home.svg';
import tablewareIcon from '../../assets/tableware.svg';
import {
  getInitialLanguage,
  LANGUAGE_STORAGE_KEY,
  supportedLanguages,
  type SupportedLanguage,
} from '../../i18n/constants';
import { clearAuthSession, getStoredUserName } from '../../lib/auth';
import styles from './TopNav.module.css';

function getNavLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive
    ? `${styles.topNav__link} ${styles.topNav__linkActive}`
    : styles.topNav__link;
}

function getCompactNavLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive
    ? `${styles.topNav__compactLink} ${styles.topNav__compactLinkActive}`
    : styles.topNav__compactLink;
}

interface TopNavProps {
  alignToWideContent?: boolean;
}

export function TopNav({ alignToWideContent = false }: TopNavProps) {
  const { i18n, t } = useTranslation('common');
  const userName = getStoredUserName() ?? t('userMenu.guest');
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const languageMenuRef = useRef<HTMLDivElement | null>(null);
  const compactMenuRef = useRef<HTMLDivElement | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(getInitialLanguage);

  const navigationItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/recipes', label: t('nav.recipes') },
    { to: '/favorites', label: t('nav.favorites') },
    { to: '/my-menu', label: t('nav.myMenu') },
  ];

  const mobileNavigationItems = [
    { to: '/', label: t('nav.home'), icon: homeIcon, end: true },
    { to: '/recipes', label: t('nav.recipes'), icon: tablewareIcon },
    { to: '/favorites', label: t('nav.favorites'), icon: heartIcon },
    { to: '/my-menu', label: t('nav.myMenu'), icon: calendarIcon },
    { to: '/profile', label: t('nav.profile', { defaultValue: 'Profile' }), icon: avatarIcon },
  ];

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (!menuRef.current?.contains(target)) {
        setIsUserMenuOpen(false);
      }

      if (!languageMenuRef.current?.contains(target)) {
        setIsLanguageMenuOpen(false);
      }

      if (!compactMenuRef.current?.contains(target)) {
        setIsCompactMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  function handleLogout() {
    clearAuthSession();
    setIsUserMenuOpen(false);
    setIsCompactMenuOpen(false);
    navigate('/auth/login');
  }

  function handleLanguageChange(language: SupportedLanguage) {
    setSelectedLanguage(language);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    void i18n.changeLanguage(language);
    setIsLanguageMenuOpen(false);
  }

  const activeLanguage = supportedLanguages.find((language) => language.value === selectedLanguage) ?? supportedLanguages[0];

  return (
    <>
      <header className={`${styles.topNav} ${alignToWideContent ? styles.topNavWide : ''}`}>
        <div className={styles.topNav__surface}>
        <NavLink className={styles.topNav__brand} to="/">
          <img alt="Rimenu" className={styles.topNav__brandImage} src={logo} />
        </NavLink>

        <nav aria-label={t('nav.primary')} className={styles.topNav__nav}>
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              className={getNavLinkClassName}
              end={item.end}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.topNav__compactMenu} ref={compactMenuRef}>
          <button
            aria-expanded={isCompactMenuOpen}
            aria-label={t('nav.primary')}
            className={styles.topNav__compactButton}
            onClick={() => setIsCompactMenuOpen((current) => !current)}
            type="button"
          >
            {isCompactMenuOpen ? (
              <X aria-hidden="true" className={styles.topNav__compactIcon} />
            ) : (
              <Menu aria-hidden="true" className={styles.topNav__compactIcon} />
            )}
          </button>

          {isCompactMenuOpen ? (
            <nav aria-label={t('nav.primary')} className={styles.topNav__compactDropdown}>
              {navigationItems.map((item) => (
                <NavLink
                  className={getCompactNavLinkClassName}
                  end={item.end}
                  key={item.to}
                  onClick={() => setIsCompactMenuOpen(false)}
                  to={item.to}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          ) : null}
        </div>

        <div className={styles.topNav__actions}>
          <div className={styles.topNav__languageWrap} ref={languageMenuRef}>
            <button
              aria-expanded={isLanguageMenuOpen}
              aria-label={t('language.change')}
              className={styles.topNav__locale}
              onClick={() => setIsLanguageMenuOpen((current) => !current)}
              type="button"
            >
              {activeLanguage.shortLabel}
            </button>

            {isLanguageMenuOpen ? (
              <div className={styles.topNav__languageDropdown}>
                {supportedLanguages.map((language) => {
                  const isSelected = selectedLanguage === language.value;

                  return (
                    <button
                      className={styles.topNav__languageItem}
                      key={language.value}
                      onClick={() => handleLanguageChange(language.value)}
                      type="button"
                    >
                      <span className={`${styles.topNav__languageCheckbox} ${
                        isSelected ? styles.topNav__languageCheckboxSelected : ''
                      }`}>
                        {isSelected ? <img alt="" className={styles.topNav__languageCheckIcon} src={checkIcon} /> : null}
                      </span>
                      <span>{t(`language.${language.value}`)}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className={styles.topNav__userMenuWrap} ref={menuRef}>
            <div className={styles.topNav__userChip}>
              <NavLink className={styles.topNav__profileLink} to="/profile">
                <img alt="" className={styles.topNav__avatarIcon} src={avatarIcon} />
                <span className={styles.topNav__userName}>{userName}</span>
              </NavLink>
              <button
                aria-expanded={isUserMenuOpen}
                aria-label={t('userMenu.open')}
                className={styles.topNav__caret}
                onClick={() => setIsUserMenuOpen((current) => !current)}
                type="button"
              >
                <img alt="" className={styles.topNav__caretIcon} src={downIcon} />
              </button>
            </div>

            {isUserMenuOpen ? (
              <div className={styles.topNav__userDropdown}>
                <NavLink
                  className={styles.topNav__dropdownItem}
                  onClick={() => setIsUserMenuOpen(false)}
                  to="/profile"
                >
                  {t('userMenu.openProfile')}
                </NavLink>
                <button className={styles.topNav__dropdownItem} onClick={handleLogout} type="button">
                  {t('userMenu.logout')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
        </div>
      </header>

      <nav aria-label={t('nav.primary')} className={styles.topNav__mobileTabs}>
        {mobileNavigationItems.map((item) => (
          <NavLink
            className={({ isActive }) =>
              isActive ? `${styles.topNav__tab} ${styles.topNav__tabActive}` : styles.topNav__tab
            }
            end={item.end}
            key={item.to}
            to={item.to}
          >
            <img alt="" className={styles.topNav__tabIcon} src={item.icon} />
            <span className={styles.topNav__tabLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
