import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import plusIcon from '../../../../assets/Plus.svg';
import calendarIcon from '../../../../assets/сalendar.svg';
import clockIcon from '../../../../assets/Clock.svg';
import type { RecipeSummary } from '../../../../types/models';
import { FavoriteButton } from '../FavoriteButton/FavoriteButton';
import { getRecipeTagLabel } from '../../utils/recipeTagLabels';
import styles from './RecipeCard.module.css';

interface RecipeCardProps {
  recipe: RecipeSummary;
  isFavorite?: boolean;
  isFavoritePending?: boolean;
  onAddToMenu?: (recipe: RecipeSummary) => void;
  onFavoriteToggle?: (recipeId: string) => void;
}

function getRecipeTags(recipe: RecipeSummary) {
  return [recipe.dietaryParams[0], recipe.allergens[0]].filter(Boolean).slice(0, 2);
}

export function RecipeCard({
  recipe,
  isFavorite = false,
  isFavoritePending = false,
  onAddToMenu,
  onFavoriteToggle,
}: RecipeCardProps) {
  const { t } = useTranslation('recipes');
  const tags = getRecipeTags(recipe);

  return (
    <article className={styles.card}>
      <Link className={styles.media} to={`/recipes/${recipe._id}`} aria-label={recipe.title}>
        {recipe.imageUrl ? (
          <img alt={recipe.title} className={styles.image} src={recipe.imageUrl} />
        ) : null}
      </Link>

      <div className={styles.body}>
        <div className={styles.textBlock}>
          <div className={styles.titleRow}>
            <Link className={styles.title} to={`/recipes/${recipe._id}`}>
              {recipe.title}
            </Link>
            {onFavoriteToggle ? (
              <div className={styles.favorite}>
                <FavoriteButton
                  isActive={isFavorite}
                  isPending={isFavoritePending}
                  onClick={() => onFavoriteToggle(recipe._id)}
                  variant="plain"
                />
              </div>
            ) : null}
          </div>

          <div className={styles.meta}>
            <span>{t('format.kcal', { value: Math.round(recipe.calories) })}</span>
            <span aria-hidden="true" className={styles.metaDot} />
            <span className={styles.protein}>{t('format.protein', { value: Math.round(recipe.macros.protein) })}</span>
          </div>

          <div className={styles.tags}>
            {tags.map((tag) => (
              <span className={styles.tag} key={tag}>
                {getRecipeTagLabel(tag, t)}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.footer}>
          <span className={styles.time}>
            <img alt="" className={styles.clockIcon} src={clockIcon} />
            <span>{t('format.minutes', { value: recipe.prepTime })}</span>
          </span>
          {onAddToMenu ? (
            <button className={styles.action} onClick={() => onAddToMenu(recipe)} type="button">
              <img alt="" className={`${styles.calendarIcon} ${styles.calendarIconDesktop}`} src={calendarIcon} />
              <img alt="" className={`${styles.plusIcon}`} src={plusIcon} />
              {t('actions.addToMenu')}
            </button>
          ) : (
            <Link className={styles.action} to="/my-menu">
              <img alt="" className={`${styles.calendarIcon} ${styles.calendarIconDesktop}`} src={calendarIcon} />
              <img alt="" className={`${styles.plusIcon}`} src={plusIcon} />
              {t('actions.addToMenu')}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
