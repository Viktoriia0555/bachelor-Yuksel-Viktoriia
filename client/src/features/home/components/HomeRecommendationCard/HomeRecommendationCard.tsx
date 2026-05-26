import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RecipeSummary } from '../../../../types/models';
import { FavoriteButton } from '../../../recipes/components/FavoriteButton/FavoriteButton';
import styles from './HomeRecommendationCard.module.css';

interface HomeRecommendationCardProps {
  recipe: RecipeSummary;
  isFavorite?: boolean;
  isFavoritePending?: boolean;
  onFavoriteToggle?: (recipeId: string) => void;
}

export function HomeRecommendationCard({
  recipe,
  isFavorite = false,
  isFavoritePending = false,
  onFavoriteToggle,
}: HomeRecommendationCardProps) {
  const { t } = useTranslation('home');
  const calories = Number.isFinite(recipe.calories) ? recipe.calories : 0;
  const protein = Number.isFinite(recipe.macros?.protein) ? recipe.macros.protein : 0;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <Link aria-label={recipe.title} className={styles.mediaLink} to={`/recipes/${recipe._id}`}>
          {recipe.imageUrl ? <img alt={recipe.title} className={styles.image} src={recipe.imageUrl} /> : null}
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

      <div className={styles.body}>
        <Link className={styles.title} to={`/recipes/${recipe._id}`}>
          {recipe.title}
        </Link>

        <div className={styles.meta}>
          <span>{t('nutrition.kcal', { value: Math.round(calories) })}</span>
          <span aria-hidden="true" className={styles.metaDot} />
          <span>{t('nutrition.protein', { value: Math.round(protein) })}</span>
        </div>
      </div>
    </article>
  );
}
