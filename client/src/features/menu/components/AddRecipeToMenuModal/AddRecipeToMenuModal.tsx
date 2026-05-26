import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import calendarIcon from '../../../../assets/сalendar.svg';
import checkIcon from '../../../../assets/Check.svg';
import clockIcon from '../../../../assets/Clock.svg';
import crossIcon from '../../../../assets/Cross.svg';
import downIcon from '../../../../assets/Down.svg';
import rectangleIcon from '../../../../assets/Rectangle.svg';
import searchIcon from '../../../../assets/search-symbol.svg';
import { getApiErrorMessage } from '../../../../lib/api';
import type { RecipeSummary, WeeklyMenuResponse } from '../../../../types/models';
import { getRecipes } from '../../../recipes/api';
import { getRecipeTagLabel } from '../../../recipes/utils/recipeTagLabels';
import { updateMenuSlot } from '../../api';
import styles from './AddRecipeToMenuModal.module.css';

const dayKeys = [
  'addRecipeModal.monday',
  'addRecipeModal.tuesday',
  'addRecipeModal.wednesday',
  'addRecipeModal.thursday',
  'addRecipeModal.friday',
  'addRecipeModal.saturday',
  'addRecipeModal.sunday',
];

type DropdownKey = 'day' | 'meal' | null;

const modalDesignWidth = 980;
const modalDesignHeight = 917;
const recipesPageSize = 30;
interface AddRecipeToMenuModalProps {
  initialDayIndex: number;
  initialRecipe?: RecipeSummary | null;
  initialSlotIndex: number;
  isOpen: boolean;
  mealNames: string[];
  profileTags: string[];
  onClose: () => void;
  onMenuUpdated?: (menu: WeeklyMenuResponse) => void;
}

function getCurrentClientDayIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
}

function getRecipeTags(recipe: RecipeSummary) {
  return [recipe.dietaryParams[0], recipe.allergens[0]].filter(Boolean).slice(0, 4);
}

export function AddRecipeToMenuModal({
  initialDayIndex,
  initialRecipe = null,
  initialSlotIndex,
  isOpen,
  mealNames,
  profileTags,
  onClose,
  onMenuUpdated,
}: AddRecipeToMenuModalProps) {
  const { t } = useTranslation('menu');
  const { t: tRecipes } = useTranslation('recipes');
  const days = dayKeys.map((key) => t(key));
  const [selectedDayIndex, setSelectedDayIndex] = useState(initialDayIndex);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(initialSlotIndex);
  const [activeDropdown, setActiveDropdown] = useState<DropdownKey>(null);
  const [searchValue, setSearchValue] = useState('');
  const [recipesPage, setRecipesPage] = useState(1);
  const [totalRecipes, setTotalRecipes] = useState(0);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeSummary | null>(null);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [modalScale, setModalScale] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function updateModalScale() {
      const availableWidth = Math.max(window.innerWidth - 64, 320);
      const availableHeight = Math.max(window.innerHeight * 0.8, 320);
      setModalScale(Math.min(1, availableWidth / modalDesignWidth, availableHeight / modalDesignHeight));
    }

    updateModalScale();
    window.addEventListener('resize', updateModalScale);

    return () => window.removeEventListener('resize', updateModalScale);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setSelectedDayIndex(initialDayIndex >= 0 ? initialDayIndex : getCurrentClientDayIndex());
    setSelectedSlotIndex(initialSlotIndex >= 0 ? initialSlotIndex : 0);
    setActiveDropdown(null);
    setSearchValue('');
    setRecipesPage(1);
    setTotalRecipes(0);
    setSelectedRecipe(initialRecipe);
    setErrorMessage(null);
  }, [initialDayIndex, initialRecipe, initialSlotIndex, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setRecipesPage(1);
    }
  }, [isOpen, searchValue]);

  useEffect(() => {
    if (!isOpen || activeDropdown === null) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Element;

      if (!target.closest('[data-modal-dropdown-root]')) {
        setActiveDropdown(null);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);

    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [activeDropdown, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setIsLoadingRecipes(true);
      setErrorMessage(null);

      try {
        const data = await getRecipes({
          limit: recipesPageSize,
          page: recipesPage,
          search: searchValue.trim() || undefined,
        });
        setTotalRecipes(data.totalRecipes);
        setRecipes((current) => {
          if (recipesPage === 1) {
            return data.recipes;
          }

          const existingIds = new Set(current.map((recipe) => recipe._id));
          return [...current, ...data.recipes.filter((recipe) => !existingIds.has(recipe._id))];
        });
        setSelectedRecipe((current) => current ?? initialRecipe ?? data.recipes[0] ?? null);
      } catch (error) {
        setErrorMessage(getApiErrorMessage(error, t('addRecipeModal.errorLoad')));
      } finally {
        setIsLoadingRecipes(false);
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [initialRecipe, isOpen, recipesPage, searchValue, t]);

  const selectedMealName =
    mealNames[selectedSlotIndex] ?? mealNames[0] ?? t('addRecipeModal.fallbackMeal', { number: 1 });
  const previewTags = useMemo(
    () => (selectedRecipe ? getRecipeTags(selectedRecipe) : []),
    [selectedRecipe],
  );

  const mobilePreviewTags = useMemo(() => previewTags.slice(0, 2), [previewTags]);
  const hasMoreRecipes = recipes.length < totalRecipes;

  if (!isOpen) {
    return null;
  }

  const shellStyle = {
    '--modal-scale': modalScale,
  } as CSSProperties;

  async function handleAddToMenu() {
    if (!selectedRecipe) {
      setErrorMessage(t('addRecipeModal.chooseBeforeAdd'));
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const updatedMenu = await updateMenuSlot({
        dayIndex: selectedDayIndex,
        slotIndex: selectedSlotIndex,
        recipeId: selectedRecipe._id,
      });
      onMenuUpdated?.(updatedMenu);
      onClose();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('addRecipeModal.errorAdd')));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.overlay} role="presentation">
      <div className={styles.modalShell} style={shellStyle}>
        <section aria-modal="true" className={styles.modal} role="dialog">
        <header className={styles.header}>
          <h2>{t('addRecipeModal.title')}</h2>
          <button aria-label={t('addRecipeModal.close')} className={styles.closeButton} onClick={onClose} type="button">
            <img alt="" src={crossIcon} />
          </button>
        </header>

        <section className={styles.mobilePreviewPanel}>
          {selectedRecipe ? (
            <article className={styles.mobileRecipeCard}>
              {selectedRecipe.imageUrl ? (
                <img alt={selectedRecipe.title} className={styles.mobileRecipeImage} src={selectedRecipe.imageUrl} />
              ) : (
                <span className={styles.mobileRecipeImagePlaceholder} />
              )}

              <div className={styles.mobileRecipeBody}>
                <h3>{selectedRecipe.title}</h3>
                <div className={styles.mobileRecipeMeta}>
                  <span>{t('addRecipeModal.formatKcal', { value: Math.round(selectedRecipe.calories) })}</span>
                  <span className={styles.mobileMetaDot} />
                  <span>{t('addRecipeModal.formatMinutes', { value: selectedRecipe.prepTime })}</span>
                </div>

                {mobilePreviewTags.length > 0 ? (
                  <div className={styles.mobileRecipeTags}>
                    {mobilePreviewTags.map((tag) => (
                      <span key={tag}>{getRecipeTagLabel(tag, tRecipes)}</span>
                    ))}
                  </div>
                ) : null}

                <p className={styles.mobileServings}>
                  {t('addRecipeModal.formatServings', { value: selectedRecipe.servings ?? 1 })}
                </p>
              </div>
            </article>
          ) : (
            <p className={styles.emptyText}>{t('addRecipeModal.choosePreview')}</p>
          )}
        </section>

        <section className={styles.filters}>
          <div className={styles.selectors}>
            <div className={styles.fieldGroup}>
              <label>{t('addRecipeModal.day')}</label>
              <div className={styles.dropdownWrap} data-modal-dropdown-root>
                <button
                  className={styles.dropdownButton}
                  onClick={() => setActiveDropdown((current) => (current === 'day' ? null : 'day'))}
                  type="button"
                >
                  <span>{days[selectedDayIndex]}</span>
                  <img alt="" src={downIcon} />
                </button>

                {activeDropdown === 'day' ? (
                  <div className={styles.dropdownMenu}>
                    {days.map((day, dayIndex) => {
                      const selected = selectedDayIndex === dayIndex;

                      return (
                        <button
                          className={styles.dropdownItem}
                          key={day}
                          onClick={() => {
                            setSelectedDayIndex(dayIndex);
                            setActiveDropdown(null);
                          }}
                          type="button"
                        >
                          <span className={`${styles.checkbox} ${selected ? styles.checkboxSelected : ''}`}>
                            {selected ? <img alt="" className={styles.checkIcon} src={checkIcon} /> : <img alt="" src={rectangleIcon} />}
                          </span>
                          <span>{day}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label>{t('addRecipeModal.meals')}</label>
              <div className={styles.dropdownWrap} data-modal-dropdown-root>
                <button
                  className={styles.dropdownButton}
                  onClick={() => setActiveDropdown((current) => (current === 'meal' ? null : 'meal'))}
                  type="button"
                >
                  <span>{selectedMealName}</span>
                  <img alt="" src={downIcon} />
                </button>

                {activeDropdown === 'meal' ? (
                  <div className={styles.dropdownMenu}>
                    {mealNames.map((mealName, slotIndex) => {
                      const selected = selectedSlotIndex === slotIndex;

                      return (
                        <button
                          className={styles.dropdownItem}
                          key={`${mealName}-${slotIndex}`}
                          onClick={() => {
                            setSelectedSlotIndex(slotIndex);
                            setActiveDropdown(null);
                          }}
                          type="button"
                        >
                          <span className={`${styles.checkbox} ${selected ? styles.checkboxSelected : ''}`}>
                            {selected ? <img alt="" className={styles.checkIcon} src={checkIcon} /> : <img alt="" src={rectangleIcon} />}
                          </span>
                          <span className={styles.truncate}>{mealName}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.searchGroup}>
            <label>{t('addRecipeModal.search')}</label>
            <div className={styles.searchField}>
              <img alt="" src={searchIcon} />
              <input
                aria-label={t('addRecipeModal.searchLabel')}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder={t('addRecipeModal.searchPlaceholder')}
                type="search"
                value={searchValue}
              />
            </div>
          </div>

          {profileTags.length > 0 ? (
            <div className={styles.profileTags}>
              {profileTags.map((tag) => (
                <span className={styles.profileTag} key={tag}>
                  {getRecipeTagLabel(tag, tRecipes)}
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <section className={styles.content}>
          <div className={styles.resultsPanel}>
            <div className={styles.panelHeader}>
              <h3>{t('addRecipeModal.result')}</h3>
              <span>
                {recipes.length}/{totalRecipes}
              </span>
            </div>

            {errorMessage ? <p className={styles.errorText}>{errorMessage}</p> : null}

            <div className={styles.resultsList}>
              {isLoadingRecipes ? <p className={styles.emptyText}>{t('addRecipeModal.loading')}</p> : null}
              {!isLoadingRecipes && recipes.length === 0 ? (
                <p className={styles.emptyText}>{t('addRecipeModal.empty')}</p>
              ) : null}

              {recipes.map((recipe) => (
                <button
                  className={`${styles.resultCard} ${
                    selectedRecipe?._id === recipe._id ? styles.resultCardSelected : ''
                  }`}
                  key={recipe._id}
                  onClick={() => setSelectedRecipe(recipe)}
                  type="button"
                >
                  {recipe.imageUrl ? (
                    <img alt={recipe.title} src={recipe.imageUrl} />
                  ) : (
                    <span className={styles.resultImagePlaceholder} />
                  )}
                  <span className={styles.resultText}>
                    <strong>{recipe.title}</strong>
                    <span>{t('addRecipeModal.formatKcal', { value: Math.round(recipe.calories) })}</span>
                  </span>
                </button>
              ))}

              {hasMoreRecipes ? (
                <button
                  className={styles.loadMoreButton}
                  disabled={isLoadingRecipes}
                  onClick={() => setRecipesPage((current) => current + 1)}
                  type="button"
                >
                  {isLoadingRecipes ? t('addRecipeModal.loadingMore') : t('addRecipeModal.loadMore')}
                </button>
              ) : null}
            </div>
          </div>

          <div className={styles.previewPanel}>
            <h3>{t('addRecipeModal.preview')}</h3>

            {selectedRecipe ? (
              <div className={styles.previewBody}>
                {selectedRecipe.imageUrl ? (
                  <img alt={selectedRecipe.title} className={styles.previewImage} src={selectedRecipe.imageUrl} />
                ) : (
                  <span className={styles.previewImagePlaceholder} />
                )}

                <h4>{selectedRecipe.title}</h4>

                <div className={styles.nutritionGrid}>
                  <span>
                    <strong>{t('addRecipeModal.formatKcal', { value: Math.round(selectedRecipe.calories) })}</strong>
                    <em>{t('addRecipeModal.calories')}</em>
                  </span>
                  <span>
                    <strong>{t('addRecipeModal.formatGrams', { value: Math.round(selectedRecipe.macros.protein) })}</strong>
                    <em>{t('addRecipeModal.protein')}</em>
                  </span>
                  <span>
                    <strong>{t('addRecipeModal.formatGrams', { value: Math.round(selectedRecipe.macros.fat) })}</strong>
                    <em>{t('addRecipeModal.fat')}</em>
                  </span>
                  <span>
                    <strong>{t('addRecipeModal.formatGrams', { value: Math.round(selectedRecipe.macros.carbs) })}</strong>
                    <em>{t('addRecipeModal.carb')}</em>
                  </span>
                </div>

                {previewTags.length > 0 ? (
                  <div className={styles.previewTags}>
                    {previewTags.map((tag) => (
                      <span key={tag}>{getRecipeTagLabel(tag, tRecipes)}</span>
                    ))}
                  </div>
                ) : null}

                <div className={styles.previewMeta}>
                  <span>
                    <img alt="" src={clockIcon} />
                    {t('addRecipeModal.formatMinutes', { value: selectedRecipe.prepTime })}
                  </span>
                  <span>{t('addRecipeModal.formatServings', { value: selectedRecipe.servings ?? 1 })}</span>
                </div>
              </div>
            ) : (
              <p className={styles.emptyText}>{t('addRecipeModal.choosePreview')}</p>
            )}
          </div>
        </section>

        <footer className={styles.footer}>
          <button className={styles.cancelButton} onClick={onClose} type="button">
            {t('addRecipeModal.cancel')}
          </button>
          <button
            className={styles.submitButton}
            disabled={isSaving || !selectedRecipe}
            onClick={handleAddToMenu}
            type="button"
          >
            <img alt="" src={calendarIcon} />
            <span>{isSaving ? t('addRecipeModal.adding') : t('addRecipeModal.add')}</span>
          </button>
        </footer>
        </section>
      </div>
    </div>
  );
}
