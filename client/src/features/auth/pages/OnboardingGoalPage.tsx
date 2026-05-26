import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import checkIcon from '../../../assets/Check.svg';
import rectangleIcon from '../../../assets/Rectangle.svg';
import { getOnboardingDraft, updateOnboardingDraft } from './onboardingDraft';
import styles from './OnboardingWizard.module.css';

const goalOptions = [
  { labelKey: 'options.goals.loseWeight', value: 'lose weight' },
  { labelKey: 'options.goals.maintainWeight', value: 'maintain weight' },
  { labelKey: 'options.goals.gainWeight', value: 'gain weight' },
  { labelKey: 'options.goals.eatHealthy', value: 'eat healthy' },
];

export function OnboardingGoalPage() {
  const { t } = useTranslation(['onboarding', 'common']);
  const navigate = useNavigate();
  const draft = useMemo(() => getOnboardingDraft(), []);
  const [selectedGoal, setSelectedGoal] = useState(draft.goal ?? 'lose weight');

  function handleNext() {
    updateOnboardingDraft({ goal: selectedGoal });
    navigate('/auth/onboarding/diet');
  }

  return (
    <section className={styles.page} aria-labelledby="onboarding-goal-title">
      <div className={styles.header}>
        <h1 className={styles.title} id="onboarding-goal-title">
          {t('goal.title')}
        </h1>
        <p className={styles.subtitle}>{t('goal.subtitle')}</p>
      </div>

      <div className={`${styles.optionPanel} ${styles.goalPanel}`} role="radiogroup" aria-label={t('goal.title')}>
        {goalOptions.map((option) => (
          <OptionRow
            isSelected={selectedGoal === option.value}
            key={option.value}
            label={t(option.labelKey)}
            onClick={() => setSelectedGoal(option.value)}
          />
        ))}
      </div>

      <div className={styles.actions}>
        <Link className={`${styles.button} ${styles.secondaryButton}`} to="/auth/start">
          {t('actions.back', { ns: 'common' })}
        </Link>
        <button className={`${styles.button} ${styles.primaryButton}`} onClick={handleNext} type="button">
          {t('actions.next', { ns: 'common' })}
        </button>
      </div>

      <StepDots activeStep={1} />
    </section>
  );
}

interface OptionRowProps {
  isSelected: boolean;
  label: string;
  onClick: () => void;
}

export function OptionRow({ isSelected, label, onClick }: OptionRowProps) {
  return (
    <button
      aria-checked={isSelected}
      className={styles.option}
      onClick={onClick}
      role="radio"
      type="button"
    >
      <span className={`${styles.checkbox} ${isSelected ? styles.checkboxSelected : ''}`}>
        {isSelected ? (
          <img alt="" className={styles.checkIcon} src={checkIcon} />
        ) : (
          <img alt="" className={styles.rectangleIcon} src={rectangleIcon} />
        )}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function StepDots({ activeStep }: { activeStep: number }) {
  const { t } = useTranslation('onboarding');

  return (
    <div className={styles.steps} aria-label={t('steps', { activeStep })}>
      {[1, 2, 3, 4].map((step) => (
        <span
          className={`${styles.stepDot} ${step === activeStep ? styles.stepDotActive : ''}`}
          key={step}
        />
      ))}
    </div>
  );
}
