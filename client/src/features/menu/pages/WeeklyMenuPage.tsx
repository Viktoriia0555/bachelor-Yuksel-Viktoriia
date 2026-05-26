import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import crossIcon from '../../../assets/Cross.svg';
import lightBulbIcon from '../../../assets/light-bulb.svg';
import plusIcon from '../../../assets/Plus.svg';
import { getApiErrorMessage } from '../../../lib/api';
import type {
  WeeklyMenuDay,
  WeeklyMenuGenerationInfo,
  WeeklyMenuResponse,
  WeeklyMenuSlot,
} from '../../../types/models';
import { getProfile } from '../../profile/api';
import { clearMenuSlot, explainMenu, generateMenu, getCurrentMenu } from '../api';
import { AddRecipeToMenuModal } from '../components/AddRecipeToMenuModal/AddRecipeToMenuModal';
import styles from './WeeklyMenuPage.module.css';

function getShortDayName(day: WeeklyMenuDay, dayFallbacks: string[]) {
  return dayFallbacks[day.dayIndex] || day.dayName.slice(0, 3);
}

function getSlot(day: WeeklyMenuDay, slotIndex: number): WeeklyMenuSlot | null {
  return day.slots.find((slot) => slot.slotIndex === slotIndex) ?? null;
}

function resolveMealNames(
  menu: WeeklyMenuResponse | null,
  profileMealNames: string[],
  fallbackMealNames: string[],
  getFallbackMealName: (index: number) => string,
) {
  const mealsPerDay = menu?.configMealsPerDay ?? (profileMealNames.length || 3);
  const baseNames = profileMealNames.length > 0 ? profileMealNames : fallbackMealNames;

  return Array.from({ length: mealsPerDay }, (_, index) => baseNames[index] ?? getFallbackMealName(index));
}

// FALLBACK NOTICE: remove this helper and the marked render/state block to disable generation diagnostics.
function buildFallbackNotice(
  info: WeeklyMenuGenerationInfo | undefined,
  translate: (key: string, options?: Record<string, unknown>) => string,
) {
  if (!info?.fallbackApplied) {
    return null;
  }

  const steps = (info.appliedRelaxations ?? []).map((relaxation) => {
    if (relaxation === 'without goal') {
      return translate('fallback.steps.withoutGoal');
    }

    const relaxedTimeMatch = relaxation.match(/^relaxed time <= (\d+)$/);

    if (relaxedTimeMatch) {
      return translate('fallback.steps.relaxedTime', { minutes: relaxedTimeMatch[1] });
    }

    const combinedRelaxationMatch = relaxation.match(/^without goal \+ relaxed time <= (\d+)$/);

    if (combinedRelaxationMatch) {
      return translate('fallback.steps.withoutGoalAndTime', { minutes: combinedRelaxationMatch[1] });
    }

    return relaxation;
  });

  const requiredSlots = info.requiredSlots ?? 0;
  const matchedStrictly = info.strictMatchedRecipes ?? 0;

  if (
    info.repeatedRecipesAllowed
    && requiredSlots > 0
    && (info.matchedRecipes ?? 0) < requiredSlots
  ) {
    steps.push(translate('fallback.steps.repeats'));
  }

  return translate('fallback.message', {
    matched: matchedStrictly,
    required: requiredSlots,
    steps: steps.length > 0 ? steps.join('; ') : translate('fallback.steps.general'),
  });
}

export function WeeklyMenuPage() {
  const { t } = useTranslation('menu');
  const fallbackMealNames = useMemo(
    () => [
      t('meals.breakfast'),
      t('meals.lunch'),
      t('meals.dinner'),
      t('meals.snack'),
      t('meals.supper'),
    ],
    [t],
  );
  const dayFallbacks = useMemo(
    () => [
      t('days.short.monday'),
      t('days.short.tuesday'),
      t('days.short.wednesday'),
      t('days.short.thursday'),
      t('days.short.friday'),
      t('days.short.saturday'),
      t('days.short.sunday'),
    ],
    [t],
  );
  const [menu, setMenu] = useState<WeeklyMenuResponse | null>(null);
  const [profileMealNames, setProfileMealNames] = useState<string[]>([]);
  const [profileTags, setProfileTags] = useState<string[]>([]);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [pendingSlotKey, setPendingSlotKey] = useState<string | null>(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [addModalSlot, setAddModalSlot] = useState<{ dayIndex: number; slotIndex: number } | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [explanationErrorMessage, setExplanationErrorMessage] = useState<string | null>(null);
  // FALLBACK NOTICE: remove this state to disable the temporary fallback warning toast.
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadPage() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [menuData, profileData] = await Promise.all([
          getCurrentMenu(),
          getProfile().catch(() => null),
        ]);

        if (isMounted) {
          setMenu(menuData);
          setProfileMealNames(profileData?.mealNames ?? []);
          setProfileTags(
            [profileData?.dietType, profileData?.goal, ...(profileData?.allergies ?? [])].filter(
              Boolean,
            ) as string[],
          );
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(getApiErrorMessage(error, t('errors.load')));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPage();

    return () => {
      isMounted = false;
    };
  }, []);

  const mealNames = useMemo(
    () =>
      resolveMealNames(menu, profileMealNames, fallbackMealNames, (index) =>
        t('format.mealFallback', { number: index + 1 }),
      ),
    [fallbackMealNames, menu, profileMealNames, t],
  );

  const days = useMemo(() => menu?.days ?? [], [menu]);
  const selectedDay =
    days.find((day) => day.dayIndex === selectedDayIndex) ??
    days[0] ??
    null;
  const mealsPerDay = mealNames.length;

  useEffect(() => {
    if (days.length === 0) {
      return;
    }

    const hasSelectedDay = days.some((day) => day.dayIndex === selectedDayIndex);

    if (!hasSelectedDay) {
      setSelectedDayIndex(days[0].dayIndex);
    }
  }, [days, selectedDayIndex]);

  // FALLBACK NOTICE: mirrors the profile toast lifetime; remove with the related state/render block.
  useEffect(() => {
    if (!fallbackNotice) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFallbackNotice(null);
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [fallbackNotice]);

  async function handleGenerateMenu() {
    setIsGenerating(true);
    setErrorMessage(null);
    setFallbackNotice(null);

    try {
      const data = await generateMenu();
      setMenu(data);
      setExplanation(null);
      // FALLBACK NOTICE: this line enables the diagnostic notification after generation.
      setFallbackNotice(buildFallbackNotice(data.generationInfo, t));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.generate')));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleExplainMenu() {
    setIsExplaining(true);
    setExplanation(null);
    setExplanationErrorMessage(null);

    try {
      const data = await explainMenu();
      setExplanation(data.explanation);
    } catch (error) {
      setExplanationErrorMessage(getApiErrorMessage(error, t('errors.explain')));
    } finally {
      setIsExplaining(false);
    }
  }

  async function handleClearSlot(dayIndex: number, slotIndex: number) {
    const slotKey = `${dayIndex}-${slotIndex}`;
    setPendingSlotKey(slotKey);
    setErrorMessage(null);

    try {
      const data = await clearMenuSlot({ dayIndex, slotIndex });
      setMenu(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.clearSlot')));
    } finally {
      setPendingSlotKey(null);
    }
  }

  const explanationText =
    explanationErrorMessage ??
    explanation ??
    t('ai.placeholder');

  return (
    <div className={styles.page}>
      {/* FALLBACK NOTICE: remove this block together with buildFallbackNotice/state to hide diagnostics. */}
      {fallbackNotice ? (
        <div aria-live="polite" className={`${styles.toast} ${styles.toastWarning}`} role="status">
          {fallbackNotice}
        </div>
      ) : null}

      <header className={styles.header}>
        <h1>{t('page.title')}</h1>
        <p>{t('page.subtitle')}</p>
      </header>

      <section className={styles.mobileDayTabs} aria-label={t('grid.day')}>
        <div className={styles.mobileDayTabsList}>
          {days.map((day) => {
            const isActive = selectedDay?.dayIndex === day.dayIndex;

            return (
              <button
                aria-pressed={isActive}
                className={`${styles.mobileDayTabButton} ${isActive ? styles.mobileDayTabButtonActive : ''}`}
                key={day.dayIndex}
                onClick={() => setSelectedDayIndex(day.dayIndex)}
                type="button"
              >
                {getShortDayName(day, dayFallbacks)}
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.toolbar} aria-label={t('page.actionsLabel')}>
        <div className={styles.weekChip}>
          <span>{t('page.thisWeek')}</span>
          <span className={styles.mealsChip}>{t('format.mealsPerDay', { value: mealsPerDay })}</span>
        </div>

        <div className={styles.toolbarActions}>
          <button
            className={styles.explainButton}
            disabled={isExplaining || isLoading}
            onClick={handleExplainMenu}
            type="button"
          >
            <img alt="" className={styles.actionIcon} src={lightBulbIcon} />
            <span>{isExplaining ? t('actions.explaining') : t('actions.explain')}</span>
          </button>

          <button
            className={styles.generateButton}
            disabled={isGenerating}
            onClick={handleGenerateMenu}
            type="button"
          >
            <img alt="" className={styles.generateIcon} src={lightBulbIcon} />
            <span>{isGenerating ? t('actions.generating') : t('actions.generate')}</span>
          </button>
        </div>
      </section>

      {errorMessage ? <p className={styles.status}>{errorMessage}</p> : null}

      <section className={`${styles.menuPanel} ${styles.desktopMenuPanel}`} aria-label={t('grid.label')}>
        {isLoading ? (
          <p className={styles.status}>{t('grid.loading')}</p>
        ) : (
          <div
            className={styles.menuGrid}
            style={{
              gridTemplateColumns: `5.5rem repeat(${mealsPerDay}, minmax(0, 1fr))`,
            }}
          >
            <div className={`${styles.headerCell} ${styles.dayHeaderCell}`}>{t('grid.day')}</div>
            {mealNames.map((mealName) => (
              <div className={styles.headerCell} key={mealName}>
                {mealName}
              </div>
            ))}

            {days.map((day) => (
              <div className={styles.dayRow} key={day.dayIndex}>
                <div className={styles.dayCell}>{getShortDayName(day, dayFallbacks)}</div>

                {mealNames.map((mealName, slotIndex) => {
                  const slot = getSlot(day, slotIndex);
                  const recipe = slot?.recipe ?? null;
                  const slotKey = `${day.dayIndex}-${slotIndex}`;

                  return (
                    <div className={styles.slotCell} key={`${day.dayIndex}-${mealName}`}>
                      {recipe ? (
                        <article className={styles.menuRecipeCard}>
                          <Link
                            className={styles.menuRecipeLink}
                            to={`/recipes/${recipe._id}`}
                          >
                            {recipe.imageUrl ? (
                              <img
                                alt={recipe.title}
                                className={styles.menuRecipeImage}
                                src={recipe.imageUrl}
                              />
                            ) : (
                              <span className={styles.menuRecipeImagePlaceholder} />
                            )}

                            <div className={styles.menuRecipeText}>
                              <h2>{recipe.title}</h2>
                              <p>{t('format.kcal', { value: Math.round(recipe.calories) })}</p>
                            </div>
                          </Link>

                          <button
                            aria-label={t('format.removeRecipe', {
                              dayName: getShortDayName(day, dayFallbacks),
                              mealName,
                              recipeTitle: recipe.title,
                            })}
                            className={styles.removeButton}
                            disabled={pendingSlotKey === slotKey}
                            onClick={() => handleClearSlot(day.dayIndex, slotIndex)}
                            type="button"
                          >
                            <img alt="" className={styles.crossIcon} src={crossIcon} />
                          </button>
                        </article>
                      ) : (
                        <button
                          className={styles.addSlotButton}
                          onClick={() => setAddModalSlot({ dayIndex: day.dayIndex, slotIndex })}
                          type="button"
                        >
                          <img alt="" className={styles.plusIcon} src={plusIcon} />
                          <span>{t('actions.add')}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles.mobileMenuPanel} aria-label={t('grid.label')}>
        <div className={styles.mobileMenuDivider} aria-hidden />
        {isLoading ? (
          <p className={styles.status}>{t('grid.loading')}</p>
        ) : selectedDay ? (
          <div className={styles.mobileMealList}>
            {mealNames.map((mealName, slotIndex) => {
              const slot = getSlot(selectedDay, slotIndex);
              const recipe = slot?.recipe ?? null;
              const slotKey = `${selectedDay.dayIndex}-${slotIndex}`;

              return (
                <article className={styles.mobileMealSection} key={`${selectedDay.dayIndex}-${mealName}`}>
                  <h3 className={styles.mobileMealTitle}>{mealName}</h3>
                  {recipe ? (
                    <div className={styles.mobileSlotCell}>
                      <article className={styles.menuRecipeCard}>
                        <Link
                          className={styles.menuRecipeLink}
                          to={`/recipes/${recipe._id}`}
                        >
                          {recipe.imageUrl ? (
                            <img
                              alt={recipe.title}
                              className={styles.menuRecipeImage}
                              src={recipe.imageUrl}
                            />
                          ) : (
                            <span className={styles.menuRecipeImagePlaceholder} />
                          )}

                          <div className={styles.menuRecipeText}>
                            <h2>{recipe.title}</h2>
                            <p>{t('format.kcal', { value: Math.round(recipe.calories) })}</p>
                          </div>
                        </Link>

                        <button
                          aria-label={t('format.removeRecipe', {
                            dayName: getShortDayName(selectedDay, dayFallbacks),
                            mealName,
                            recipeTitle: recipe.title,
                          })}
                          className={styles.removeButton}
                          disabled={pendingSlotKey === slotKey}
                          onClick={() => handleClearSlot(selectedDay.dayIndex, slotIndex)}
                          type="button"
                        >
                          <img alt="" className={styles.crossIcon} src={crossIcon} />
                        </button>
                      </article>
                    </div>
                  ) : (
                    <button
                      className={styles.addSlotButton}
                      onClick={() => setAddModalSlot({ dayIndex: selectedDay.dayIndex, slotIndex })}
                      type="button"
                    >
                      <img alt="" className={styles.plusIcon} src={plusIcon} />
                      <span>{t('actions.add')}</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : null}
      </section>

      <section className={styles.aiPanel}>
        <div className={styles.aiHeader}>
          <img alt="" className={styles.aiIcon} src={lightBulbIcon} />
          <h2>{t('ai.title')}</h2>
        </div>
        <p className={explanation || explanationErrorMessage ? styles.aiText : styles.aiPlaceholder}>
          {explanationText}
        </p>
      </section>

      <AddRecipeToMenuModal
        initialDayIndex={addModalSlot?.dayIndex ?? -1}
        initialSlotIndex={addModalSlot?.slotIndex ?? -1}
        isOpen={Boolean(addModalSlot)}
        mealNames={mealNames}
        onClose={() => setAddModalSlot(null)}
        onMenuUpdated={setMenu}
        profileTags={profileTags}
      />
    </div>
  );
}
