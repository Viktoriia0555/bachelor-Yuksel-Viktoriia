import { Lightbulb, Sparkles } from 'lucide-react';
import { type UIEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui';
import tablewareIcon from '../../../assets/tableware.svg';
import { getApiErrorMessage } from '../../../lib/api';
import type {
  DailySuggestionResponse,
  RecipeSummary,
  WeeklyMenuResponse,
} from '../../../types/models';
import { getDailySuggestion, getRecommendations } from '../api';
import { HomeRecommendationCard } from '../components/HomeRecommendationCard/HomeRecommendationCard';
import { getCurrentMenu } from '../../menu/api';
import { toggleFavorite } from '../../recipes/api';
import styles from './HomePage.module.css';

type FavoriteMap = Record<string, boolean>;
type FavoritePendingMap = Record<string, boolean>;
const localizedDayKeys = [
  'addRecipeModal.monday',
  'addRecipeModal.tuesday',
  'addRecipeModal.wednesday',
  'addRecipeModal.thursday',
  'addRecipeModal.friday',
  'addRecipeModal.saturday',
  'addRecipeModal.sunday',
];

function buildInitialFavoriteMap(recipes: RecipeSummary[]) {
  return recipes.reduce<FavoriteMap>((accumulator, recipe) => {
    accumulator[recipe._id] = false;
    return accumulator;
  }, {});
}

function isMenuEmpty(menu: WeeklyMenuResponse | null) {
  if (!menu) {
    return true;
  }

  return menu.days.every((day) => day.slots.every((slot) => !slot.recipe));
}

function getTodayDayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

function getNextWeekStartDate() {
  const today = new Date();
  const daysUntilNextMonday = 7 - getTodayDayIndex();
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() + daysUntilNextMonday);

  const year = nextMonday.getFullYear();
  const month = String(nextMonday.getMonth() + 1).padStart(2, '0');
  const day = String(nextMonday.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function buildPreviewDays(menu: WeeklyMenuResponse | null, nextWeekMenu: WeeklyMenuResponse | null) {
  if (!menu) {
    return [];
  }

  const todayDayIndex = getTodayDayIndex();
  const daysRemainingThisWeek = menu.days.slice(todayDayIndex);

  return [...daysRemainingThisWeek, ...(nextWeekMenu?.days ?? [])].slice(0, 3);
}

export function HomePage() {
  const { t } = useTranslation(['home', 'common', 'menu']);
  const [menu, setMenu] = useState<WeeklyMenuResponse | null>(null);
  const [nextWeekMenu, setNextWeekMenu] = useState<WeeklyMenuResponse | null>(null);
  const [recommendations, setRecommendations] = useState<RecipeSummary[]>([]);
  const [dailySuggestion, setDailySuggestion] = useState<DailySuggestionResponse | null>(null);
  const [favoriteMap, setFavoriteMap] = useState<FavoriteMap>({});
  const [favoritePendingMap, setFavoritePendingMap] = useState<FavoritePendingMap>({});
  const [isContentLoading, setIsContentLoading] = useState(true);
  const [contentErrorMessage, setContentErrorMessage] = useState<string | null>(null);
  const [isSuggestionLoading, setIsSuggestionLoading] = useState(true);
  const [activeRecommendationPage, setActiveRecommendationPage] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadHomeContent() {
      setIsContentLoading(true);
      setContentErrorMessage(null);

      try {
        const shouldLoadNextWeek = getTodayDayIndex() > 4;
        const [menuData, nextWeekMenuData, recommendationsData] = await Promise.all([
          getCurrentMenu(),
          shouldLoadNextWeek ? getCurrentMenu({ startDate: getNextWeekStartDate() }) : Promise.resolve(null),
          getRecommendations({ limit: 8 })
        ]);

        if (!isMounted) {
          return;
        }

        setMenu(menuData);
        setNextWeekMenu(nextWeekMenuData);
        setRecommendations(recommendationsData.recipes);
        setFavoriteMap(buildInitialFavoriteMap(recommendationsData.recipes));
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setContentErrorMessage(getApiErrorMessage(error, t('errors.load')));
      } finally {
        if (isMounted) {
          setIsContentLoading(false);
        }
      }
    }

    async function loadDailySuggestion() {
      setIsSuggestionLoading(true);

      try {
        const dailySuggestionData = await getDailySuggestion();

        if (!isMounted) {
          return;
        }

        setDailySuggestion(dailySuggestionData);
      } catch (_error) {
        if (!isMounted) {
          return;
        }

        setDailySuggestion(null);
      } finally {
        if (isMounted) {
          setIsSuggestionLoading(false);
        }
      }
    }

    loadHomeContent();
    loadDailySuggestion();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleFavoriteToggle(recipeId: string) {
    setFavoritePendingMap((current) => ({ ...current, [recipeId]: true }));

    try {
      const response = await toggleFavorite(recipeId);

      if (response.isFavorite) {
        setRecommendations((current) => current.filter((recipe) => recipe._id !== recipeId));
        setFavoriteMap((current) => {
          const nextMap = { ...current };
          delete nextMap[recipeId];
          return nextMap;
        });
      } else {
        setFavoriteMap((current) => ({ ...current, [recipeId]: false }));
      }
    } catch (error) {
      setContentErrorMessage(getApiErrorMessage(error, t('errors.favorite')));
    } finally {
      setFavoritePendingMap((current) => ({ ...current, [recipeId]: false }));
    }
  }

  const previewDays = buildPreviewDays(menu, nextWeekMenu);
  const showEmptyMenuState = isMenuEmpty(menu) && isMenuEmpty(nextWeekMenu);
  const recommendationPageCount = Math.max(1, Math.ceil(recommendations.length / 2));

  useEffect(() => {
    setActiveRecommendationPage((current) => Math.min(current, recommendationPageCount - 1));
  }, [recommendationPageCount]);

  function handleRecommendationsScroll(event: UIEvent<HTMLDivElement>) {
    const { clientWidth, scrollLeft, scrollWidth } = event.currentTarget;
    const maxScroll = scrollWidth - clientWidth;

    if (maxScroll <= 0 || recommendationPageCount === 1) {
      setActiveRecommendationPage(0);
      return;
    }

    const page = Math.round((scrollLeft / maxScroll) * (recommendationPageCount - 1));
    setActiveRecommendationPage(page);
  }

  return (
    <div className={styles.page}>
      <section className={styles.surfaceBlock}>
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionHeading}>
              <h1 className={styles.sectionTitle}>{t('weeklyMenu.title')}</h1>
              <p className={styles.sectionSubtitle}>{t('weeklyMenu.subtitle')}</p>
            </div>
            <Link className={`${styles.sectionAction} ${styles.desktopOnly}`} to="/my-menu">
              {t('weeklyMenu.viewFull')}
            </Link>
          </div>

          {isContentLoading ? (
            <div className={styles.status}>
              <p className={styles.message}>{t('weeklyMenu.loading')}</p>
            </div>
          ) : contentErrorMessage ? (
            <div className={styles.status}>
              <p className={styles.message}>{contentErrorMessage}</p>
              <Button onClick={() => window.location.reload()} variant="secondary">
                {t('weeklyMenu.tryAgain')}
              </Button>
            </div>
          ) : showEmptyMenuState ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyText}>
                {t('weeklyMenu.empty')}
              </p>
              <Link className={styles.menuLinkButton} to="/my-menu">
                {t('weeklyMenu.open')}
              </Link>
            </div>
          ) : (
            <div className={styles.weeklyBoard}>
              <div className={styles.weeklyBoardInner}>
                {previewDays.map((day) => (
                  <article className={styles.dayColumn} key={day.dayIndex}>
                    <header className={styles.dayHeader}>
                      <div className={styles.dayHeaderTitle}>
                        <img alt="" className={styles.dayHeaderIcon} src={tablewareIcon} />
                        <h2 className={styles.dayTitle}>
                          {t(localizedDayKeys[day.dayIndex], { ns: 'menu' })}
                        </h2>
                      </div>
                      <Link className={`${styles.sectionAction} ${styles.mobileOnly}`} to="/my-menu">
                        {t('weeklyMenu.viewFull')}
                      </Link>
                    </header>

                    <div className={styles.daySlots}>
                      {day.slots.filter((slot) => slot.recipe).map((slot) => (
                        <div className={styles.slotRow} key={slot.slotKey}>
                          <span aria-hidden="true" className={styles.slotDot} />
                          <div className={styles.slotText}>
                            <span className={styles.slotLabel}>
                              {slot.slotIndex === 0
                                ? t('mealNames.breakfast')
                                : slot.slotIndex === 1
                                  ? t('mealNames.lunch')
                                  : slot.slotIndex === 2
                                    ? t('mealNames.dinner')
                                    : t('mealNames.meal')}
                            </span>
                            <span className={styles.slotRecipe}>{slot.recipe?.title}</span>
                          </div>
                          <span className={styles.slotCalories}>
                            {t('nutrition.kcal', { value: slot.recipe?.calories ?? 0 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionHeading}>
              <h2 className={styles.sectionTitle}>{t('recommendations.title')}</h2>
              <p className={styles.sectionSubtitle}>{t('recommendations.subtitle')}</p>
            </div>
            <Link className={styles.sectionAction} to="/recipes">
              {t('recommendations.seeMore')}
            </Link>
          </div>

          {isContentLoading ? (
            <div className={styles.status}>
              <p className={styles.message}>{t('recommendations.loading')}</p>
            </div>
          ) : contentErrorMessage ? (
            <div className={styles.status}>
              <p className={styles.message}>{contentErrorMessage}</p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className={styles.status}>
              <p className={styles.message}>
                {t('recommendations.empty')}
              </p>
            </div>
          ) : (
            <>
              <div className={styles.recipesGrid} onScroll={handleRecommendationsScroll}>
                {recommendations.map((recipe) => (
                  <HomeRecommendationCard
                    isFavorite={Boolean(favoriteMap[recipe._id])}
                    isFavoritePending={Boolean(favoritePendingMap[recipe._id])}
                    key={recipe._id}
                    onFavoriteToggle={handleFavoriteToggle}
                    recipe={recipe}
                  />
                ))}
              </div>

              <div aria-hidden="true" className={styles.carouselDots}>
                {Array.from({ length: recommendationPageCount }).map((_, index) => (
                  <span
                    className={`${styles.carouselDot} ${
                      index === activeRecommendationPage ? styles.carouselDotActive : ''
                    }`}
                    key={index}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </section>

      <section className={styles.dailySuggestion}>
        <div className={styles.dailySuggestionMain}>
          <span className={styles.dailySuggestionIcon}>
            <Lightbulb size={22} />
          </span>
          <div>
            <p className={styles.dailySuggestionText}>
              {dailySuggestion?.suggestion ?? t('dailySuggestion.fallback')}
            </p>
            {isSuggestionLoading ? <p className={styles.dailySuggestionMeta}>{t('dailySuggestion.loading')}</p> : null}
            {dailySuggestion?.basedOnWeeklyMenu ? (
              <p className={styles.dailySuggestionMeta}>{t('dailySuggestion.menuBased')}</p>
            ) : null}
          </div>
        </div>
        <span className={styles.dailySuggestionSparkles} aria-hidden="true">
          <Sparkles color="var(--color-text-secondary)" size={20} />
        </span>
      </section>
    </div>
  );
}
