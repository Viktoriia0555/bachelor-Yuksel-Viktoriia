import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import checkIcon from '../../../assets/Check.svg';
import downIcon from '../../../assets/Down.svg';
import pencilIcon from '../../../assets/pencil.svg';
import rectangleIcon from '../../../assets/Rectangle.svg';
import userAvatar from '../../../assets/user-avatar.svg';
import { getApiErrorMessage } from '../../../lib/api';
import { setStoredUserName } from '../../../lib/auth';
import type { UserProfile } from '../../../types/models';
import { getProfile, updateAuth, updatePreferences } from '../api';
import styles from './ProfilePage.module.css';

type DropdownKey = 'diet' | 'goal' | 'allergies' | 'mealsPerDay' | 'maxCookingTime' | null;

interface Option {
  labelKey: string;
  value: string;
}

interface ToastMessage {
  message: string;
  tone: 'success' | 'error';
}

const dietOptions: Option[] = [
  { labelKey: 'foodPreferences.options.balanced', value: 'balanced' },
  { labelKey: 'foodPreferences.options.vegan', value: 'vegan' },
  { labelKey: 'foodPreferences.options.vegetarian', value: 'vegetarian' },
  { labelKey: 'foodPreferences.options.pescatarian', value: 'pescatarian' },
  { labelKey: 'foodPreferences.options.glutenFree', value: 'gluten-free' },
  { labelKey: 'foodPreferences.options.dairyFree', value: 'dairy-free' },
  { labelKey: 'foodPreferences.options.highProtein', value: 'high-protein' },
  { labelKey: 'foodPreferences.options.lowCarb', value: 'low-carb' },
];

const goalOptions: Option[] = [
  { labelKey: 'foodPreferences.options.loseWeight', value: 'lose weight' },
  { labelKey: 'foodPreferences.options.gainWeight', value: 'gain weight' },
  { labelKey: 'foodPreferences.options.eatHealthy', value: 'eat healthy' },
  { labelKey: 'foodPreferences.options.maintainWeight', value: 'maintain weight' },
];

const allergyOptions: Option[] = [
  { labelKey: 'foodPreferences.options.nuts', value: 'nuts' },
  { labelKey: 'foodPreferences.options.soy', value: 'soy' },
  { labelKey: 'foodPreferences.options.dairy', value: 'dairy' },
  { labelKey: 'foodPreferences.options.eggs', value: 'eggs' },
  { labelKey: 'foodPreferences.options.wheat', value: 'wheat' },
  { labelKey: 'foodPreferences.options.fish', value: 'fish' },
  { labelKey: 'foodPreferences.options.gluten', value: 'gluten' },
];

const mealsPerDayOptions = [2, 3, 4, 5];
const cookingTimeOptions: Array<Option & { minutes: number }> = [
  { labelKey: 'options.cooking.under15', value: '15', minutes: 15 },
  { labelKey: 'options.cooking.from15To30', value: '30', minutes: 30 },
  { labelKey: 'options.cooking.from30To60', value: '60', minutes: 60 },
  { labelKey: 'options.cooking.over60', value: '480', minutes: 480 },
];

function getOptionLabel(options: Option[], value: string | undefined, translate: (key: string) => string) {
  const option = options.find((currentOption) => currentOption.value === value);
  return option ? translate(option.labelKey) : value ?? '';
}

function getCookingTimeLabel(minutes: number | undefined, translate: (key: string) => string) {
  if (!minutes || minutes <= 15) return translate('options.cooking.under15');
  if (minutes <= 30) return translate('options.cooking.from15To30');
  if (minutes <= 60) return translate('options.cooking.from30To60');
  return translate('options.cooking.over60');
}

function resizeMealNames(
  currentNames: string[],
  mealsPerDay: number,
  defaultMealNames: string[],
  translate: (key: string, options: { number: number }) => string,
) {
  return Array.from(
    { length: mealsPerDay },
    (_, index) => currentNames[index] ?? defaultMealNames[index] ?? translate('options.meals.fallback', { number: index + 1 }),
  );
}

export function ProfilePage() {
  const { t } = useTranslation('profile');
  const defaultMealNames = useMemo(
    () => [
      t('options.meals.breakfast'),
      t('options.meals.lunch'),
      t('options.meals.dinner'),
      t('options.meals.snack'),
      t('options.meals.supper'),
    ],
    [t],
  );
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dietType, setDietType] = useState('balanced');
  const [goal, setGoal] = useState('eat healthy');
  const [allergies, setAllergies] = useState<string[]>([]);
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [mealNames, setMealNames] = useState<string[]>([]);
  const [maxCookingTime, setMaxCookingTime] = useState(60);
  const [activeDropdown, setActiveDropdown] = useState<DropdownKey>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthSaving, setIsAuthSaving] = useState(false);
  const [isPreferencesSaving, setIsPreferencesSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const data = await getProfile();

        if (!isMounted) return;

        setProfile(data);
        setName(data.name);
        setEmail(data.email);
        setDietType(data.dietType ?? 'balanced');
        setGoal(data.goal ?? 'eat healthy');
        setAllergies(data.allergies ?? []);
        setMealsPerDay(data.mealsPerDay ?? 3);
        setMealNames(resizeMealNames(data.mealNames ?? [], data.mealsPerDay ?? 3, defaultMealNames, t));
        setMaxCookingTime(data.maxCookingTime ?? 60);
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

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [defaultMealNames, t]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Element;

      if (!target.closest('[data-profile-dropdown-root]')) {
        setActiveDropdown(null);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToast(null);
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  const allergyLabel = useMemo(() => {
    if (allergies.length === 0) {
      return t('options.none');
    }

    return allergies.map((value) => getOptionLabel(allergyOptions, value, t)).join(', ');
  }, [allergies]);

  async function handleSaveAuth() {
    setIsAuthSaving(true);
    setToast(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setToast({ message: t('errors.invalidEmail'), tone: 'error' });
      setIsAuthSaving(false);
      return;
    }

    try {
      const updatedProfile = await updateAuth({ name, email });
      setProfile(updatedProfile);
      setStoredUserName(updatedProfile.name);
      setToast({ message: t('messages.authSaved'), tone: 'success' });
    } catch (error) {
      setToast({ message: getApiErrorMessage(error, t('errors.updateAuth')), tone: 'error' });
    } finally {
      setIsAuthSaving(false);
    }
  }

  async function handleSavePreferences() {
    setIsPreferencesSaving(true);
    setToast(null);

    try {
      const updatedProfile = await updatePreferences({
        allergies,
        dietType,
        goal,
        maxCookingTime,
        mealNames,
        mealsPerDay,
        repeatMeals: profile?.repeatMeals ?? true,
      });
      setProfile(updatedProfile);
      setToast({ message: t('messages.preferencesSaved'), tone: 'success' });
    } catch (error) {
      setToast({ message: getApiErrorMessage(error, t('errors.updatePreferences')), tone: 'error' });
    } finally {
      setIsPreferencesSaving(false);
    }
  }

  function handleMealsPerDayChange(nextMealsPerDay: number) {
    setMealsPerDay(nextMealsPerDay);
    setMealNames((current) => resizeMealNames(current, nextMealsPerDay, defaultMealNames, t));
    setActiveDropdown(null);
  }

  function toggleAllergy(value: string) {
    setAllergies((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  if (isLoading) {
    return <p className={styles.status}>{t('page.loading')}</p>;
  }

  return (
    <div className={styles.page}>
      {toast ? (
        <div
          aria-live="polite"
          className={`${styles.toast} ${toast.tone === 'success' ? styles.toastSuccess : styles.toastError}`}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          {toast.message}
        </div>
      ) : null}

      <h1 className={styles.pageTitle}>{t('page.title')}</h1>

      {errorMessage ? <p className={styles.errorMessage}>{errorMessage}</p> : null}

      <div className={styles.panels}>
        <section className={styles.panel} aria-label={t('page.userLabel')}>
          <img alt="" className={styles.avatar} src={userAvatar} />
          <h2 className={styles.userName}>{profile?.name ?? name}</h2>
          <p className={styles.userEmail}>{profile?.email ?? email}</p>

          <div className={styles.formFields}>
            <label className={styles.fieldGroup}>
              <span>{t('auth.fullName')}</span>
              <span className={styles.inputShell}>
                <input onChange={(event) => setName(event.target.value)} type="text" value={name} />
                <img alt="" src={pencilIcon} />
              </span>
            </label>

            <label className={styles.fieldGroup}>
              <span>{t('auth.email')}</span>
              <span className={styles.inputShell}>
                <input onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
                <img alt="" src={pencilIcon} />
              </span>
            </label>

            <div className={styles.fieldGroup}>
              <span>{t('auth.password')}</span>
              <button
                className={styles.inputShell}
                onClick={() => navigate('/auth/forgot-password')}
                type="button"
              >
                <span className={styles.passwordDots}>••••••••</span>
                <img alt="" src={pencilIcon} />
              </button>
            </div>
          </div>

          <button
            className={styles.saveButton}
            disabled={isAuthSaving}
            onClick={handleSaveAuth}
            type="button"
          >
            {isAuthSaving ? t('options.saving') : t('options.saveChanges')}
          </button>
        </section>

        <section className={styles.panel} aria-label={t('foodPreferences.title')}>
          <h2 className={styles.sectionTitle}>{t('foodPreferences.title')}</h2>

          <div className={styles.preferenceFields}>
            <PreferenceDropdown
              activeDropdown={activeDropdown}
              displayValue={getOptionLabel(dietOptions, dietType, t)}
              dropdownKey="diet"
              label={t('foodPreferences.diet')}
              onToggle={setActiveDropdown}
            >
              {dietOptions.map((option) => (
                <DropdownOption
                  isSelected={dietType === option.value}
                  key={option.value}
                  label={t(option.labelKey)}
                  onClick={() => {
                    setDietType(option.value);
                    setActiveDropdown(null);
                  }}
                />
              ))}
            </PreferenceDropdown>

            <PreferenceDropdown
              activeDropdown={activeDropdown}
              displayValue={getOptionLabel(goalOptions, goal, t)}
              dropdownKey="goal"
              label={t('foodPreferences.goal')}
              onToggle={setActiveDropdown}
            >
              {goalOptions.map((option) => (
                <DropdownOption
                  isSelected={goal === option.value}
                  key={option.value}
                  label={t(option.labelKey)}
                  onClick={() => {
                    setGoal(option.value);
                    setActiveDropdown(null);
                  }}
                />
              ))}
            </PreferenceDropdown>

            <PreferenceDropdown
              activeDropdown={activeDropdown}
              displayValue={allergyLabel}
              dropdownKey="allergies"
              label={t('foodPreferences.allergies')}
              onToggle={setActiveDropdown}
            >
              {allergyOptions.map((option) => (
                <DropdownOption
                  isSelected={allergies.includes(option.value)}
                  key={option.value}
                  label={t(option.labelKey)}
                  onClick={() => toggleAllergy(option.value)}
                />
              ))}
            </PreferenceDropdown>

            <PreferenceDropdown
              activeDropdown={activeDropdown}
              displayValue={String(mealsPerDay)}
              dropdownKey="mealsPerDay"
              label={t('foodPreferences.mealsPerDay')}
              onToggle={setActiveDropdown}
            >
              {mealsPerDayOptions.map((option) => (
                <DropdownOption
                  isSelected={mealsPerDay === option}
                  key={option}
                  label={String(option)}
                  onClick={() => handleMealsPerDayChange(option)}
                />
              ))}
            </PreferenceDropdown>

            <PreferenceDropdown
              activeDropdown={activeDropdown}
              displayValue={getCookingTimeLabel(maxCookingTime, t)}
              dropdownKey="maxCookingTime"
              label={t('foodPreferences.maxCookingTime')}
              onToggle={setActiveDropdown}
            >
              {cookingTimeOptions.map((option) => (
                <DropdownOption
                  isSelected={maxCookingTime === option.minutes}
                  key={option.value}
                  label={t(option.labelKey)}
                  onClick={() => {
                    setMaxCookingTime(option.minutes);
                    setActiveDropdown(null);
                  }}
                />
              ))}
            </PreferenceDropdown>
          </div>

          <button
            className={styles.saveButton}
            disabled={isPreferencesSaving}
            onClick={handleSavePreferences}
            type="button"
          >
            {isPreferencesSaving ? t('options.saving') : t('options.saveChanges')}
          </button>
        </section>
      </div>
    </div>
  );
}

interface PreferenceDropdownProps {
  activeDropdown: DropdownKey;
  children: ReactNode;
  displayValue: string;
  dropdownKey: Exclude<DropdownKey, null>;
  label: string;
  onToggle: (key: DropdownKey) => void;
}

function PreferenceDropdown({
  activeDropdown,
  children,
  displayValue,
  dropdownKey,
  label,
  onToggle,
}: PreferenceDropdownProps) {
  const isOpen = activeDropdown === dropdownKey;

  return (
    <div className={styles.dropdownGroup} data-profile-dropdown-root>
      <span className={styles.dropdownLabel}>{label}</span>
      <div className={styles.dropdownWrap}>
        <button
          aria-expanded={isOpen}
          className={styles.dropdownButton}
          onClick={() => onToggle(isOpen ? null : dropdownKey)}
          type="button"
        >
          <span>{displayValue}</span>
          <img alt="" src={downIcon} />
        </button>
        {isOpen ? <div className={styles.dropdownMenu}>{children}</div> : null}
      </div>
    </div>
  );
}

interface DropdownOptionProps {
  isSelected: boolean;
  label: string;
  onClick: () => void;
}

function DropdownOption({ isSelected, label, onClick }: DropdownOptionProps) {
  return (
    <button className={styles.dropdownItem} onClick={onClick} type="button">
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
