import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '../../../lib/api';
import type { RecipeSummary } from '../../../types/models';
import { AddRecipeToMenuModal } from '../../menu/components/AddRecipeToMenuModal/AddRecipeToMenuModal';
import { getProfile } from '../../profile/api';
import { RecipeCard } from '../../recipes/components/RecipeCard/RecipeCard';
import { toggleFavorite } from '../../recipes/api';
import { getFavorites } from '../api';
import styles from './FavoritesPage.module.css';

type FavoritePendingMap = Record<string, boolean>;

function buildProfileTags(
  dietType: string | undefined,
  goal: string | undefined,
  allergies: string[] | undefined,
) {
  return [dietType, goal, ...(allergies ?? [])].filter(Boolean) as string[];
}

export function FavoritesPage() {
  const { t } = useTranslation('favorites');
  const fallbackMealNames = useMemo(
    () => [t('meals.breakfast'), t('meals.lunch'), t('meals.dinner')],
    [t],
  );
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [favoritePendingMap, setFavoritePendingMap] = useState<FavoritePendingMap>({});
  const [menuMealNames, setMenuMealNames] = useState(fallbackMealNames);
  const [menuProfileTags, setMenuProfileTags] = useState<string[]>([]);
  const [addToMenuRecipe, setAddToMenuRecipe] = useState<RecipeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadFavorites() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const data = await getFavorites({ limit: 12, page: 1 });

        if (isMounted) {
          setRecipes(data.recipes);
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

    loadFavorites();

    return () => {
      isMounted = false;
    };
  }, [t]);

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

  async function handleFavoriteToggle(recipeId: string) {
    setFavoritePendingMap((current) => ({ ...current, [recipeId]: true }));

    try {
      const response = await toggleFavorite(recipeId);

      if (!response.isFavorite) {
        setRecipes((current) => current.filter((recipe) => recipe._id !== recipeId));
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.favorite')));
    } finally {
      setFavoritePendingMap((current) => ({ ...current, [recipeId]: false }));
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.panel} aria-label={t('page.label')}>
        <h1 className={styles.title}>{t('page.title')}</h1>

        {errorMessage ? <p className={styles.status}>{errorMessage}</p> : null}

        {isLoading ? <p className={styles.status}>{t('page.loading')}</p> : null}

        {!isLoading && !errorMessage && recipes.length === 0 ? (
          <p className={styles.status}>{t('page.empty')}</p>
        ) : null}

        <div className={styles.grid}>
          {recipes.map((recipe) => (
            <RecipeCard
              isFavorite
              isFavoritePending={Boolean(favoritePendingMap[recipe._id])}
              key={recipe._id}
              onAddToMenu={setAddToMenuRecipe}
              onFavoriteToggle={handleFavoriteToggle}
              recipe={recipe}
            />
          ))}
        </div>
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
