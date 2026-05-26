import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import checkIcon from '../../../assets/Check.svg';
import circleIcon from '../../../assets/circle.svg';
import crossIcon from '../../../assets/Cross.svg';
import plusIcon from '../../../assets/Plus.svg';
import { getOnboardingDraft, updateOnboardingDraft } from './onboardingDraft';
import { StepDots } from './OnboardingGoalPage';
import styles from './OnboardingWizard.module.css';

const quickAllergies = ['nuts', 'dairy', 'soy'];
const allergyOptions = [
  { labelKey: 'options.allergies.nuts', value: 'nuts' },
  { labelKey: 'options.allergies.eggs', value: 'eggs' },
  { labelKey: 'options.allergies.gluten', value: 'gluten' },
  { labelKey: 'options.allergies.fish', value: 'fish' },
  { labelKey: 'options.allergies.wheat', value: 'wheat' },
  { labelKey: 'options.allergies.dairy', value: 'dairy' },
  { labelKey: 'options.allergies.soy', value: 'soy' },
];

function getAllergyLabelKey(value: string) {
  return allergyOptions.find((option) => option.value === value)?.labelKey ?? value;
}

export function OnboardingAllergiesPage() {
  const { t } = useTranslation(['onboarding', 'common']);
  const navigate = useNavigate();
  const draft = useMemo(() => getOnboardingDraft(), []);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(draft.allergies ?? []);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const hasNoAllergies = selectedAllergies.length === 0;

  function toggleAllergy(value: string) {
    setSelectedAllergies((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function handleNext() {
    updateOnboardingDraft({ allergies: selectedAllergies });
    navigate('/auth/onboarding/meals');
  }

  return (
    <section className={`${styles.page} ${styles.allergiesPage}`} aria-labelledby="onboarding-allergies-title">
      <div className={styles.header}>
        <h1 className={styles.title} id="onboarding-allergies-title">
          {t('allergies.title')}
        </h1>
        <p className={styles.subtitle}>{t('allergies.subtitle')}</p>
      </div>

      <div className={styles.allergiesPanel} aria-label={t('allergies.common')}>
        {quickAllergies.map((allergy) => (
          <button
            className={`${styles.chipButton} ${
              selectedAllergies.includes(allergy) ? styles.chipButtonActive : ''
            }`}
            key={allergy}
            onClick={() => toggleAllergy(allergy)}
            type="button"
          >
            {t(getAllergyLabelKey(allergy))}
          </button>
        ))}
      </div>

      <button className={styles.noAllergiesButton} onClick={() => setSelectedAllergies([])} type="button">
        {hasNoAllergies ? (
          <span className={styles.circleSelected} />
        ) : (
          <img alt="" className={styles.circleIcon} src={circleIcon} />
        )}
        <span>{t('allergies.none')}</span>
      </button>

      <button className={styles.addAllergyButton} onClick={() => setIsModalOpen(true)} type="button">
        <img alt="" src={plusIcon} />
        <span>{t('allergies.add')}</span>
      </button>

      <div className={styles.actions}>
        <Link className={`${styles.button} ${styles.secondaryButton}`} to="/auth/onboarding/diet">
          {t('actions.back', { ns: 'common' })}
        </Link>
        <button className={`${styles.button} ${styles.primaryButton}`} onClick={handleNext} type="button">
          {t('actions.next', { ns: 'common' })}
        </button>
      </div>

      <StepDots activeStep={3} />

      {isModalOpen ? (
        <AllergyModal
          initialSelectedAllergies={selectedAllergies}
          onClose={() => setIsModalOpen(false)}
          onSave={(nextAllergies) => {
            setSelectedAllergies(nextAllergies);
            setIsModalOpen(false);
          }}
        />
      ) : null}
    </section>
  );
}

interface AllergyModalProps {
  initialSelectedAllergies: string[];
  onClose: () => void;
  onSave: (allergies: string[]) => void;
}

function AllergyModal({ initialSelectedAllergies, onClose, onSave }: AllergyModalProps) {
  const { t } = useTranslation(['onboarding', 'common']);
  const [modalSelection, setModalSelection] = useState(initialSelectedAllergies);

  function toggleModalAllergy(value: string) {
    setModalSelection((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  return (
    <div className={styles.modalOverlay} role="presentation">
      <section className={styles.modal} aria-labelledby="add-allergy-title" role="dialog" aria-modal="true">
        <header className={styles.modalHeader}>
          <h2 id="add-allergy-title">{t('allergies.modalTitle')}</h2>
          <button
            className={styles.modalCloseButton}
            onClick={onClose}
            type="button"
            aria-label={t('allergies.errorClose')}
          >
            <img alt="" src={crossIcon} />
          </button>
        </header>

        <div className={styles.modalList}>
          {allergyOptions.map((option) => {
            const isSelected = modalSelection.includes(option.value);

            return (
              <button
                className={styles.modalOption}
                key={option.value}
                onClick={() => toggleModalAllergy(option.value)}
                type="button"
              >
                <span
                  className={`${styles.modalCheckbox} ${
                    isSelected ? styles.modalCheckboxSelected : ''
                  }`}
                >
                  {isSelected ? <img alt="" className={styles.modalCheckIcon} src={checkIcon} /> : null}
                </span>
                <span>{t(option.labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.modalActions}>
          <button className={`${styles.button} ${styles.secondaryButton}`} onClick={onClose} type="button">
            {t('actions.cancel', { ns: 'common' })}
          </button>
          <button
            className={`${styles.button} ${styles.primaryButton}`}
            onClick={() => onSave(modalSelection)}
            type="button"
          >
            {t('actions.save', { ns: 'common' })}
          </button>
        </div>
      </section>
    </div>
  );
}
