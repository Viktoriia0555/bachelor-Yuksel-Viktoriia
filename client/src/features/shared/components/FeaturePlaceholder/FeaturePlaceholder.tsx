import { SectionCard } from '../../../../components/ui';
import styles from './FeaturePlaceholder.module.css';

interface FeaturePlaceholderProps {
  title: string;
  description: string;
}

export function FeaturePlaceholder({ description, title }: FeaturePlaceholderProps) {
  return (
    <SectionCard description={description} title={title}>
      <div className={styles.placeholder} />
    </SectionCard>
  );
}
