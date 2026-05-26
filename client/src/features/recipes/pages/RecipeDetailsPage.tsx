import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import arrowIcon from '../../../assets/arrow.svg';
import calendarIcon from '../../../assets/сalendar.svg';
import clockIcon from '../../../assets/Clock.svg';
import lightBulbIcon from '../../../assets/light-bulb.svg';
import { getApiErrorMessage } from '../../../lib/api';
import type { RecipeDetails } from '../../../types/models';
import { AddRecipeToMenuModal } from '../../menu/components/AddRecipeToMenuModal/AddRecipeToMenuModal';
import { getCurrentUser } from '../../auth/api';
import { getProfile } from '../../profile/api';
import { FavoriteButton } from '../components/FavoriteButton/FavoriteButton';
import { getRecipeById, getRecipeInsight, toggleFavorite } from '../api';
import { getRecipeTagLabel } from '../utils/recipeTagLabels';
import styles from './RecipeDetailsPage.module.css';

function formatMacro(value: number | undefined) {
  return Math.round(value ?? 0);
}

function getRecipeTags(recipe: RecipeDetails) {
  return [recipe.dietaryParams[0], recipe.allergens[0]].filter(Boolean).slice(0, 2);
}

function buildProfileTags(
  dietType: string | undefined,
  goal: string | undefined,
  allergies: string[] | undefined,
) {
  return [dietType, goal, ...(allergies ?? [])].filter(Boolean) as string[];
}

export function RecipeDetailsPage() {
  const { t } = useTranslation('recipes');
  const fallbackMealNames = useMemo(
    () => [t('meals.breakfast'), t('meals.lunch'), t('meals.dinner')],
    [t],
  );
  const { recipeId } = useParams<{ recipeId: string }>();
  const [recipe, setRecipe] = useState<RecipeDetails | null>(null);
  const [insight, setInsight] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInsightLoading, setIsInsightLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isFavoritePending, setIsFavoritePending] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [menuMealNames, setMenuMealNames] = useState(fallbackMealNames);
  const [menuProfileTags, setMenuProfileTags] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [insightErrorMessage, setInsightErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadRecipe() {
      if (!recipeId) {
        setErrorMessage(t('errors.missingId'));
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const data = await getRecipeById(recipeId);

        if (isMounted) {
          setRecipe(data);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(getApiErrorMessage(error, t('errors.loadDetails')));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadRecipe();

    return () => {
      isMounted = false;
    };
  }, [recipeId, t]);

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

    async function loadFavoriteState() {
      if (!recipeId) {
        return;
      }

      try {
        const currentUser = await getCurrentUser();

        if (isMounted) {
          setIsFavorite(currentUser.favorites.includes(recipeId));
        }
      } catch {
        if (isMounted) {
          setIsFavorite(false);
        }
      }
    }

    loadFavoriteState();

    return () => {
      isMounted = false;
    };
  }, [recipeId]);

  const tags = useMemo(() => (recipe ? getRecipeTags(recipe) : []), [recipe]);

  async function handleFavoriteToggle() {
    if (!recipeId) {
      return;
    }

    setIsFavoritePending(true);

    try {
      const response = await toggleFavorite(recipeId);
      setIsFavorite(response.isFavorite);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('errors.favorite')));
    } finally {
      setIsFavoritePending(false);
    }
  }

  async function handleGenerateInsight() {
    if (!recipeId) {
      return;
    }

    setIsInsightLoading(true);
    setInsightErrorMessage(null);

    try {
      const response = await getRecipeInsight(recipeId);
      setInsight(response.insight);
    } catch (error) {
      setInsightErrorMessage(getApiErrorMessage(error, t('errors.insight')));
    } finally {
      setIsInsightLoading(false);
    }
  }

  if (isLoading) {
    return <p className={styles.status}>{t('list.loadingDetails')}</p>;
  }

  if (errorMessage && !recipe) {
    return <p className={styles.status}>{errorMessage}</p>;
  }

  if (!recipe) {
    return <p className={styles.status}>{t('list.notFound')}</p>;
  }

  return (
    <div className={styles.page}>
      <nav aria-label={t('list.backToRecipes')} className={styles.breadcrumbs}>
        <Link className={styles.backLink} to="/recipes">
          <img alt="" className={styles.arrowIcon} src={arrowIcon} />
          <span>{t('list.backToRecipes')}</span>
        </Link>
        <span className={styles.breadcrumbCurrent}>{t('list.breadcrumb', { title: recipe.title })}</span>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.title}>{recipe.title}</h1>

          {tags.length > 0 ? (
            <div className={styles.tags}>
              {tags.map((tag) => (
                <span className={styles.tag} key={tag}>
                  {getRecipeTagLabel(tag, t)}
                </span>
              ))}
            </div>
          ) : null}

          <div className={styles.recipeMeta}>
            <span className={styles.time}>
              <img alt="" className={styles.clockIcon} src={clockIcon} />
              <span>{t('format.minutes', { value: recipe.prepTime })}</span>
            </span>
            <span aria-hidden className={styles.recipeMetaSeparator}>|</span>
            <span className={styles.servings}>{t('format.servings', { value: recipe.servings ?? 1 })}</span>
          </div>

          <div className={styles.actions}>
            <button className={styles.addButton} onClick={() => setIsAddModalOpen(true)} type="button">
              <img alt="" className={styles.addCalendarIcon} src={calendarIcon} />
              <span>{t('actions.addToMenu')}</span>
            </button>

            <button
              className={styles.insightButton}
              disabled={isInsightLoading}
              onClick={handleGenerateInsight}
              type="button"
            >
              <img alt="" className={styles.insightButtonIcon} src={lightBulbIcon} />
              <span>{isInsightLoading ? t('actions.generating') : t('actions.generateInsight')}</span>
            </button>

            <FavoriteButton
              isActive={isFavorite}
              isPending={isFavoritePending}
              onClick={handleFavoriteToggle}
              variant="details"
            />
          </div>
        </div>

        {recipe.imageUrl ? (
          <img alt={recipe.title} className={styles.heroImage} src={recipe.imageUrl} />
        ) : (
          <div className={styles.heroImagePlaceholder} />
        )}
      </section>

      <section className={styles.nutritionGrid} aria-label={t('details.nutritionLabel')}>
        <article className={styles.nutritionCard}>
          <strong>{t('format.kcal', { value: Math.round(recipe.calories ?? 0) })}</strong>
          <span>{t('details.calories')}</span>
        </article>
        <article className={styles.nutritionCard}>
          <strong>{t('format.grams', { value: formatMacro(recipe.macros.protein) })}</strong>
          <span>{t('details.protein')}</span>
        </article>
        <article className={styles.nutritionCard}>
          <strong>{t('format.grams', { value: formatMacro(recipe.macros.fat) })}</strong>
          <span>{t('details.fat')}</span>
        </article>
        <article className={styles.nutritionCard}>
          <strong>{t('format.grams', { value: formatMacro(recipe.macros.carbs) })}</strong>
          <span>{t('details.carbs')}</span>
        </article>
      </section>

      <section className={styles.detailGrid}>
        <div className={styles.detailPanelsMerged}>
          <article className={styles.detailPanel}>
            <h2>{t('details.ingredients')}</h2>
            <ul className={styles.ingredientsList}>
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient}>{ingredient}</li>
              ))}
            </ul>
          </article>

          <div aria-hidden className={styles.detailPanelDivider} />

          <article className={styles.detailPanel}>
            <h2>{t('details.instructions')}</h2>
            <ol className={styles.instructionsList}>
              {recipe.instructions.map((instruction, index) => (
                <li key={`${instruction}-${index}`}>{instruction}</li>
              ))}
            </ol>
          </article>
        </div>
      </section>

      <section className={styles.aiPanel}>
        <div className={styles.aiHeader}>
          <img alt="" className={styles.aiIcon} src={lightBulbIcon} />
          <h2>{t('details.aiInsights')}</h2>
        </div>
        <p>
          {insightErrorMessage ??
            insight ??
            t('insight.placeholder')}
        </p>
      </section>

      <AddRecipeToMenuModal
        initialDayIndex={-1}
        initialRecipe={recipe}
        initialSlotIndex={-1}
        isOpen={isAddModalOpen}
        mealNames={menuMealNames}
        onClose={() => setIsAddModalOpen(false)}
        profileTags={menuProfileTags}
      />
    </div>
  );
}
