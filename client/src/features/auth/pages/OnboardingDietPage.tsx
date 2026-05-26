import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { getOnboardingDraft, updateOnboardingDraft } from './onboardingDraft';
import { OptionRow, StepDots } from './OnboardingGoalPage';
import styles from './OnboardingWizard.module.css';

const dietOptions = [
  { labelKey: 'options.diets.balanced', value: 'balanced' },
  { labelKey: 'options.diets.vegan', value: 'vegan' },
  { labelKey: 'options.diets.vegetarian', value: 'vegetarian' },
  { labelKey: 'options.diets.pescatarian', value: 'pescatarian' },
  { labelKey: 'options.diets.glutenFree', value: 'gluten-free' },
  { labelKey: 'options.diets.dairyFree', value: 'dairy-free' },
  { labelKey: 'options.diets.highProtein', value: 'high-protein' },
  { labelKey: 'options.diets.lowCarb', value: 'low-carb' },
];

export function OnboardingDietPage() {
  const { t } = useTranslation(['onboarding', 'common']);
  const navigate = useNavigate();
  const draft = useMemo(() => getOnboardingDraft(), []);
  const [selectedDiet, setSelectedDiet] = useState(draft.dietType ?? 'balanced');

  function handleNext() {
    updateOnboardingDraft({ dietType: selectedDiet });
    navigate('/auth/onboarding/allergies');
  }

  return (
    <section className={`${styles.page} ${styles.dietPage}`} aria-labelledby="onboarding-diet-title">
      <div className={styles.header}>
        <h1 className={styles.title} id="onboarding-diet-title">
          {t('diet.title')}
        </h1>
        <p className={styles.subtitle}>{t('diet.subtitle')}</p>
      </div>

      <div className={styles.optionPanel} role="radiogroup" aria-label={t('diet.title')}>
        {dietOptions.map((option) => (
          <OptionRow
            isSelected={selectedDiet === option.value}
            key={option.value}
            label={t(option.labelKey)}
            onClick={() => setSelectedDiet(option.value)}
          />
        ))}
      </div>

      <div className={styles.actions}>
        <Link className={`${styles.button} ${styles.secondaryButton}`} to="/auth/onboarding/goal">
          {t('actions.back', { ns: 'common' })}
        </Link>
        <button className={`${styles.button} ${styles.primaryButton}`} onClick={handleNext} type="button">
          {t('actions.next', { ns: 'common' })}
        </button>
      </div>

      <StepDots activeStep={2} />
    </section>
  );
}
