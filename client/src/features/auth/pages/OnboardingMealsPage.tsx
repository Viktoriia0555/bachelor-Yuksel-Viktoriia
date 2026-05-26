import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import pencilIcon from '../../../assets/pencil.svg';
import { getApiErrorMessage } from '../../../lib/api';
import { completeOnboarding } from '../../profile/api';
import { clearOnboardingDraft, getOnboardingDraft, updateOnboardingDraft } from './onboardingDraft';
import { StepDots } from './OnboardingGoalPage';
import styles from './OnboardingWizard.module.css';

const defaultMealNameKeys = [
  'meals.defaultNames.breakfast',
  'meals.defaultNames.lunch',
  'meals.defaultNames.dinner',
  'meals.defaultNames.snack',
  'meals.defaultNames.supper',
];

function resizeMealNames(currentNames: string[], mealsPerDay: number, fallbackMealNames: string[]) {
  return Array.from(
    { length: mealsPerDay },
    (_, index) => currentNames[index] ?? fallbackMealNames[index] ?? `Meal ${index + 1}`,
  );
}

export function OnboardingMealsPage() {
  const { t } = useTranslation(['onboarding', 'common']);
  const navigate = useNavigate();
  const draft = useMemo(() => getOnboardingDraft(), []);
  const defaultMealNames = defaultMealNameKeys.map((key) => t(key));
  const [mealsPerDay, setMealsPerDay] = useState(draft.mealsPerDay ?? 3);
  const [mealNames, setMealNames] = useState(() =>
    resizeMealNames(draft.mealNames ?? defaultMealNames, draft.mealsPerDay ?? 3, defaultMealNames),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleMealsPerDayChange(nextMealsPerDay: number) {
    setMealsPerDay(nextMealsPerDay);
    setMealNames((current) => resizeMealNames(current, nextMealsPerDay, defaultMealNames));
  }

  function handleMealNameChange(index: number, value: string) {
    setMealNames((current) => current.map((mealName, currentIndex) => (
      currentIndex === index ? value : mealName
    )));
  }

  async function handleSave() {
    const nextMealNames = resizeMealNames(mealNames, mealsPerDay, defaultMealNames).map((mealName, index) =>
      mealName.trim() || defaultMealNames[index] || `Meal ${index + 1}`,
    );

    updateOnboardingDraft({ mealsPerDay, mealNames: nextMealNames });
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const currentDraft = getOnboardingDraft();

      await completeOnboarding({
        allergies: currentDraft.allergies ?? [],
        dietType: currentDraft.dietType ?? 'balanced',
        goal: currentDraft.goal ?? 'eat healthy',
        maxCookingTime: 60,
        mealNames: nextMealNames,
        mealsPerDay,
        repeatMeals: true,
      });

      clearOnboardingDraft();
      navigate('/');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, t('meals.error')));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className={`${styles.page} ${styles.mealsPage}`} aria-labelledby="onboarding-meals-title">
      <div className={styles.header}>
        <h1 className={styles.title} id="onboarding-meals-title">
          {t('meals.title')}
        </h1>
        <p className={styles.subtitle}>{t('meals.subtitle')}</p>
      </div>

      <div className={styles.mealsStepper} aria-label={t('meals.title')}>
        <button
          className={styles.stepperButton}
          disabled={mealsPerDay <= 2}
          onClick={() => handleMealsPerDayChange(mealsPerDay - 1)}
          type="button"
        >
          -
        </button>
        <span>{mealsPerDay}</span>
        <button
          className={styles.stepperButton}
          disabled={mealsPerDay >= 5}
          onClick={() => handleMealsPerDayChange(mealsPerDay + 1)}
          type="button"
        >
          +
        </button>
      </div>

      <div className={styles.mealNamesPanel}>
        {mealNames.map((mealName, index) => (
          <label className={styles.mealNameField} key={index}>
            <input
              aria-label={t('meals.fieldLabel', { number: index + 1 })}
              onChange={(event) => handleMealNameChange(index, event.target.value)}
              type="text"
              value={mealName}
            />
            <img alt="" src={pencilIcon} />
          </label>
        ))}
      </div>

      {errorMessage ? <p className={styles.errorMessage}>{errorMessage}</p> : null}

      <div className={styles.actions}>
        <Link className={`${styles.button} ${styles.secondaryButton}`} to="/auth/onboarding/allergies">
          {t('actions.back', { ns: 'common' })}
        </Link>
        <button
          className={`${styles.button} ${styles.primaryButton}`}
          disabled={isSaving}
          onClick={handleSave}
          type="button"
        >
          {isSaving ? t('meals.saving') : t('actions.save', { ns: 'common' })}
        </button>
      </div>

      <StepDots activeStep={4} />
    </section>
  );
}
