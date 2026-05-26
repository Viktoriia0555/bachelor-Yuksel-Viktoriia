import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import checkIcon from '../../../assets/Check.svg';
import crossIcon from '../../../assets/Cross.svg';
import downIcon from '../../../assets/Down.svg';
import rectangleIcon from '../../../assets/Rectangle.svg';
import searchIcon from '../../../assets/search-symbol.svg';
import { getApiErrorMessage } from '../../../lib/api';
import type { RecipeSummary } from '../../../types/models';
import { AddRecipeToMenuModal } from '../../menu/components/AddRecipeToMenuModal/AddRecipeToMenuModal';
import { getProfile } from '../../profile/api';
import { getRecipes, type GetRecipesParams, toggleFavorite } from '../api';
import { RecipeCard } from '../components/RecipeCard/RecipeCard';
import styles from './RecipesPage.module.css';

type FilterKey = 'diet' | 'allergies' | 'time' | 'goal';
type FavoriteMap = Record<string, boolean>;
type FavoritePendingMap = Record<string, boolean>;

const PAGE_SIZE = 9;

interface FilterOption {
  labelKey: string;
  value: string;
}

const filterLabelKeys: Record<FilterKey, string> = {
  diet: 'filters.diet',
  allergies: 'filters.allergies',
  time: 'filters.time',
  goal: 'filters.goal',
};

const filterOptions: Record<FilterKey, FilterOption[]> = {
  diet: [
    { labelKey: 'filters.options.vegan', value: 'vegan' },
    { labelKey: 'filters.options.vegetarian', value: 'vegetarian' },
    { labelKey: 'filters.options.pescatarian', value: 'pescatarian' },
    { labelKey: 'filters.options.glutenFree', value: 'gluten-free' },
    { labelKey: 'filters.options.dairyFree', value: 'dairy-free' },
    { labelKey: 'filters.options.highProtein', value: 'high-protein' },
    { labelKey: 'filters.options.lowCarb', value: 'low-carb' },
  ],
  allergies: [
    { labelKey: 'filters.options.nuts', value: 'nuts' },
    { labelKey: 'filters.options.soy', value: 'soy' },
    { labelKey: 'filters.options.dairy', value: 'dairy' },
    { labelKey: 'filters.options.eggs', value: 'eggs' },
    { labelKey: 'filters.options.wheat', value: 'wheat' },
    { labelKey: 'filters.options.fish', value: 'fish' },
    { labelKey: 'filters.options.gluten', value: 'gluten' },
  ],
  time: [
    { labelKey: 'filters.options.under15', value: 'under-15' },
    { labelKey: 'filters.options.under30', value: 'under-30' },
    { labelKey: 'filters.options.under60', value: 'under-60' },
    { labelKey: 'filters.options.over60', value: 'over-60' },
  ],
  goal: [
    { labelKey: 'filters.options.loseWeight', value: 'lose weight' },
    { labelKey: 'filters.options.gainWeight', value: 'gain weight' },
    { labelKey: 'filters.options.eatHealthy', value: 'eat healthy' },
    { labelKey: 'filters.options.maintainWeight', value: 'maintain weight' },
  ],
};

const filterOrder: FilterKey[] = ['diet', 'allergies', 'time', 'goal'];

function buildProfileTags(
  dietType: string | undefined,
  goal: string | undefined,
  allergies: string[] | undefined,
) {
  return [dietType, goal, ...(allergies ?? [])].filter(Boolean) as string[];
}

function buildInitialFavoriteMap(recipes: RecipeSummary[]) {
  return recipes.reduce<FavoriteMap>((accumulator, recipe) => {
    accumulator[recipe._id] = false;
    return accumulator;
  }, {});
}

function getTimeParams(timeValue: string | null): Pick<GetRecipesParams, 'minTime' | 'maxTime'> {
  if (timeValue === 'under-15') {
    return { maxTime: 15 };
  }

  if (timeValue === 'under-30') {
    return { maxTime: 30 };
  }

  if (timeValue === 'under-60') {
    return { maxTime: 60 };
  }

  if (timeValue === 'over-60') {
    return { minTime: 60 };
  }

  return {};
}

function findLabelKey(filterKey: FilterKey, value: string) {
  return filterOptions[filterKey].find((option) => option.value === value)?.labelKey ?? value;
}

export function RecipesPage() {
  const { t } = useTranslation('recipes');
  const fallbackMealNames = useMemo(
    () => [t('meals.breakfast'), t('meals.lunch'), t('meals.dinner')],
    [t],
  );
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [lastLoadedPage, setLastLoadedPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearchValue, setDebouncedSearchValue] = useState('');
  const [selectedDiet, setSelectedDiet] = useState<string | null>(null);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterKey | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [favoriteMap, setFavoriteMap] = useState<FavoriteMap>({});
  const [favoritePendingMap, setFavoritePendingMap] = useState<FavoritePendingMap>({});
  const [menuMealNames, setMenuMealNames] = useState(fallbackMealNames);
  const [menuProfileTags, setMenuProfileTags] = useState<string[]>([]);
  const [addToMenuRecipe, setAddToMenuRecipe] = useState<RecipeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const loadMoreLockedRef = useRef(false);

  const queryParamsBase = useMemo(() => {
    const timeParams = getTimeParams(selectedTime);
    return {
      limit: PAGE_SIZE,
      search: debouncedSearchValue || undefined,
      diet: selectedDiet || undefined,
      allergens: selectedAllergies.length > 0 ? selectedAllergies.join(',') : undefined,
      goals: selectedGoals.length > 0 ? selectedGoals.join(',') : undefined,
      ...timeParams,
    };
  }, [debouncedSearchValue, selectedAllergies, selectedDiet, selectedGoals, selectedTime]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchValue(searchValue.trim());
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [searchValue]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Element;

      if (!target.closest('[data-recipe-filter-root]')) {
        setActiveFilter(null);
      }

      if (!target.closest('[data-recipe-search-root]')) {
        setIsSearchFocused(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadMenuContext() {
      try {
        const profile = await getProfile();

        if (isMounted) {
          setMenuMealNames(profile.mealNames.length > 0 ? profile.mealNames : fallbackMealNames);
          setMenuProfileTags(buildProfileTags(profile.dietType, profile.goal, profile.allergies));
        }
      } catch {
        if (isMounted) {
          setMenuMealNames(fallbackMealNames);
          setMenuProfileTags([]);
        }
      }
    }

    loadMenuContext();

    return () => {
      isMounted = false;
    };
  }, [fallbackMealNames]);

  useEffect(() => {
    let isMounted = true;

    async function loadFirstPage() {
      setIsLoading(true);
      setIsLoadingMore(false);
      loadMoreLockedRef.current = false;
      setErrorMessage(null);
      setLastLoadedPage(0);
      setHasMore(true);

      try {
        const data = await getRecipes({
          ...queryParamsBase,
          page: 1,
        });

        if (!isMounted) {
          return;
        }

        setRecipes(data.recipes);
        setFavoriteMap((current) => ({ ...buildInitialFavoriteMap(data.recipes), ...current }));
        setLastLoadedPage(data.currentPage);
        setHasMore(data.currentPage < data.totalPages);
      } catch (error) {
        if (isMounted) {
          setErrorMessage(getApiErrorMessage(error, t('errors.loadList')));
          setRecipes([]);
          setLastLoadedPage(0);
          setHasMore(false);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadFirstPage();

    return () => {
      isMounted = false;
    };
  }, [queryParamsBase, t]);

  const appendRecipes = useCallback((incoming: RecipeSummary[]) => {
    setRecipes((previous) => {
      if (incoming.length === 0) {
        return previous;
      }

      const seen = new Set(previous.map((recipe) => recipe._id));
      const merged = [...previous];

      incoming.forEach((recipe) => {
        if (!seen.has(recipe._id)) {
          seen.add(recipe._id);
          merged.push(recipe);
        }
      });

      return merged;
    });

    setFavoriteMap((current) => ({
      ...buildInitialFavoriteMap(incoming),
      ...current,
    }));
  }, []);

  const loadMoreRecipes = useCallback(async () => {
    if (
      loadMoreLockedRef.current
      || !hasMore
      || isLoading
      || isLoadingMore
      || lastLoadedPage < 1
    ) {
      return;
    }

    loadMoreLockedRef.current = true;
    setIsLoadingMore(true);

    try {
      const data = await getRecipes({
        ...queryParamsBase,
        page: lastLoadedPage + 1,
      });

      appendRecipes(data.recipes);
      setLastLoadedPage(data.currentPage);
      setHasMore(data.currentPage < data.totalPages);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.loadList')));
    } finally {
      loadMoreLockedRef.current = false;
      setIsLoadingMore(false);
    }
  }, [
    appendRecipes,
    hasMore,
    isLoading,
    isLoadingMore,
    lastLoadedPage,
    queryParamsBase,
    t,
  ]);

  const loadMoreRecipesRef = useRef(loadMoreRecipes);
  loadMoreRecipesRef.current = loadMoreRecipes;

  useEffect(() => {
    const node = loadMoreSentinelRef.current;

    if (!node || !hasMore || lastLoadedPage < 1 || isLoading) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;

        if (!entry?.isIntersecting) {
          return;
        }

        void loadMoreRecipesRef.current();
      },
      { root: null, rootMargin: '180px', threshold: 0 },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoading, lastLoadedPage, recipes.length, queryParamsBase]);

  const selectedTags = useMemo(() => {
    const tags: Array<{ filterKey: FilterKey; label: string; value: string }> = [];

    if (selectedDiet) {
      tags.push({ filterKey: 'diet', label: t(findLabelKey('diet', selectedDiet)), value: selectedDiet });
    }

    selectedAllergies.forEach((value) => {
      tags.push({ filterKey: 'allergies', label: t(findLabelKey('allergies', value)), value });
    });

    if (selectedTime) {
      tags.push({ filterKey: 'time', label: t(findLabelKey('time', selectedTime)), value: selectedTime });
    }

    selectedGoals.forEach((value) => {
      tags.push({ filterKey: 'goal', label: t(findLabelKey('goal', value)), value });
    });

    return tags;
  }, [selectedAllergies, selectedDiet, selectedGoals, selectedTime, t]);

  const searchSuggestions = useMemo(
    () => recipes.map((recipe) => recipe.title).slice(0, 7),
    [recipes],
  );

  function isOptionSelected(filterKey: FilterKey, value: string) {
    if (filterKey === 'diet') {
      return selectedDiet === value;
    }

    if (filterKey === 'allergies') {
      return selectedAllergies.includes(value);
    }

    if (filterKey === 'time') {
      return selectedTime === value;
    }

    return selectedGoals.includes(value);
  }

  function toggleFilterOption(filterKey: FilterKey, value: string) {
    if (filterKey === 'diet') {
      setSelectedDiet((current) => (current === value ? null : value));
      return;
    }

    if (filterKey === 'allergies') {
      setSelectedAllergies((current) =>
        current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
      );
      return;
    }

    if (filterKey === 'time') {
      setSelectedTime((current) => (current === value ? null : value));
      return;
    }

    setSelectedGoals((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function removeTag(filterKey: FilterKey, value: string) {
    if (filterKey === 'diet') {
      setSelectedDiet(null);
      return;
    }

    if (filterKey === 'allergies') {
      setSelectedAllergies((current) => current.filter((item) => item !== value));
      return;
    }

    if (filterKey === 'time') {
      setSelectedTime(null);
      return;
    }

    setSelectedGoals((current) => current.filter((item) => item !== value));
  }

  async function handleFavoriteToggle(recipeId: string) {
    setFavoritePendingMap((current) => ({ ...current, [recipeId]: true }));

    try {
      const response = await toggleFavorite(recipeId);
      setFavoriteMap((current) => ({ ...current, [recipeId]: response.isFavorite }));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.favorite')));
    } finally {
      setFavoritePendingMap((current) => ({ ...current, [recipeId]: false }));
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>{t('list.title')}</h1>

      <section className={styles.panel} aria-label={t('list.catalogLabel')}>
        <div className={styles.controls}>
          <div className={styles.searchWrap} data-recipe-search-root>
            <label className={styles.searchField}>
              <img alt="" className={styles.searchIcon} src={searchIcon} />
              <input
                aria-label={t('list.searchLabel')}
                className={styles.searchInput}
                onBlur={() => setIsSearchFocused(false)}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder={t('list.searchPlaceholder')}
                type="search"
                value={searchValue}
              />
            </label>

            {isSearchFocused && searchSuggestions.length > 0 ? (
              <div className={styles.searchSuggestions}>
                {searchSuggestions.map((title) => (
                  <button
                    className={styles.searchSuggestion}
                    key={title}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      setSearchValue(title);
                      setIsSearchFocused(false);
                    }}
                    type="button"
                  >
                    {title}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className={styles.filters}>
            {filterOrder.map((filterKey) => (
              <div className={styles.filterWrap} data-recipe-filter-root key={filterKey}>
                <button
                  aria-expanded={activeFilter === filterKey}
                  className={styles.filterButton}
                  onClick={() =>
                    setActiveFilter((current) => (current === filterKey ? null : filterKey))
                  }
                  type="button"
                >
                  <span className={styles.filterButtonLabel}>{t(filterLabelKeys[filterKey])}</span>
                  <img alt="" className={styles.downIcon} src={downIcon} />
                </button>

                {activeFilter === filterKey ? (
                  <div className={styles.dropdown}>
                    {filterOptions[filterKey].map((option) => {
                      const selected = isOptionSelected(filterKey, option.value);

                      return (
                        <button
                          className={styles.dropdownItem}
                          key={option.value}
                          onClick={() => toggleFilterOption(filterKey, option.value)}
                          type="button"
                        >
                          <span
                            className={`${styles.checkbox} ${
                              selected ? styles.checkboxSelected : ''
                            }`}
                          >
                            {selected ? (
                              <img alt="" className={styles.checkIcon} src={checkIcon} />
                            ) : (
                              <img alt="" className={styles.rectangleIcon} src={rectangleIcon} />
                            )}
                          </span>
                          <span>{t(option.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.divider} />

        {selectedTags.length > 0 ? (
          <div className={styles.selectedTags}>
            {selectedTags.map((tag) => (
              <button
                className={styles.selectedTag}
                key={`${tag.filterKey}-${tag.value}`}
                onClick={() => removeTag(tag.filterKey, tag.value)}
                type="button"
              >
                <span className={styles.selectedTagText}>{tag.label}</span>
                <img alt="" className={styles.crossIcon} src={crossIcon} />
              </button>
            ))}
          </div>
        ) : null}

        {errorMessage ? <p className={styles.status}>{errorMessage}</p> : null}

        <div
          className={`${styles.grid} ${selectedTags.length === 0 ? styles.gridNoTags : ''}`}
          aria-busy={isLoading || isLoadingMore}
        >
          {recipes.map((recipe) => (
            <RecipeCard
              isFavorite={Boolean(favoriteMap[recipe._id])}
              isFavoritePending={Boolean(favoritePendingMap[recipe._id])}
              key={recipe._id}
              onAddToMenu={setAddToMenuRecipe}
              onFavoriteToggle={handleFavoriteToggle}
              recipe={recipe}
            />
          ))}
        </div>

        {hasMore && !errorMessage ? (
          <div aria-hidden className={styles.loadMoreSentinel} ref={loadMoreSentinelRef} />
        ) : null}

        {isLoadingMore ? <p className={styles.loadMoreStatus}>{t('list.loadingMore')}</p> : null}

        {!isLoading && !errorMessage && recipes.length === 0 ? (
          <p className={styles.status}>{t('list.empty')}</p>
        ) : null}
      </section>

      <AddRecipeToMenuModal
        initialDayIndex={-1}
        initialRecipe={addToMenuRecipe}
        initialSlotIndex={-1}
        isOpen={Boolean(addToMenuRecipe)}
        mealNames={menuMealNames}
        onClose={() => setAddToMenuRecipe(null)}
        profileTags={menuProfileTags}
      />
    </div>
  );
}
