import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, getInitialLanguage } from './constants';
import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import enErrors from './locales/en/errors.json';
import enHome from './locales/en/home.json';
import enFavorites from './locales/en/favorites.json';
import enMenu from './locales/en/menu.json';
import enOnboarding from './locales/en/onboarding.json';
import enProfile from './locales/en/profile.json';
import enRecipes from './locales/en/recipes.json';
import ukAuth from './locales/uk/auth.json';
import ukCommon from './locales/uk/common.json';
import ukErrors from './locales/uk/errors.json';
import ukHome from './locales/uk/home.json';
import ukFavorites from './locales/uk/favorites.json';
import ukMenu from './locales/uk/menu.json';
import ukOnboarding from './locales/uk/onboarding.json';
import ukProfile from './locales/uk/profile.json';
import ukRecipes from './locales/uk/recipes.json';

const initialLanguage = getInitialLanguage();

i18n
  .use(initReactI18next)
  .init({
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: {
      escapeValue: false,
    },
    lng: initialLanguage,
    ns: ['common', 'auth', 'onboarding', 'home', 'recipes', 'favorites', 'menu', 'profile', 'errors'],
    defaultNS: 'common',
    resources: {
      en: {
        auth: enAuth,
        common: enCommon,
        errors: enErrors,
        favorites: enFavorites,
        home: enHome,
        menu: enMenu,
        onboarding: enOnboarding,
        profile: enProfile,
        recipes: enRecipes,
      },
      uk: {
        auth: ukAuth,
        common: ukCommon,
        errors: ukErrors,
        favorites: ukFavorites,
        home: ukHome,
        menu: ukMenu,
        onboarding: ukOnboarding,
        profile: ukProfile,
        recipes: ukRecipes,
      },
    },
  });

export { i18n };
