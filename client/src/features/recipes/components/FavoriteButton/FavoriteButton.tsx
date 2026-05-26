import { Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  isActive?: boolean;
  isPending?: boolean;
  onClick: () => void;
  variant?: 'default' | 'plain' | 'details';
}

export function FavoriteButton({
  isActive = false,
  isPending = false,
  onClick,
  variant = 'default',
}: FavoriteButtonProps) {
  const { t } = useTranslation('recipes');
  const classNames = [
    styles.button,
    variant === 'plain' ? styles.plain : '',
    variant === 'details' ? styles.details : '',
    isActive ? styles.active : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      aria-label={isActive ? t('favorites.remove') : t('favorites.add')}
      className={classNames}
      disabled={isPending}
      onClick={onClick}
      type="button"
    >
      <Heart
        aria-hidden="true"
        className={styles.icon}
        fill={isActive ? 'currentColor' : 'none'}
        strokeWidth={variant === 'default' ? 2 : 1.8}
      />
    </button>
  );
}
