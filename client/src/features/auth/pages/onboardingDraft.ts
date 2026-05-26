export interface OnboardingDraft {
  goal?: string;
  dietType?: string;
  allergies?: string[];
  mealsPerDay?: number;
  mealNames?: string[];
}

const ONBOARDING_DRAFT_KEY = 'rimenu.onboarding.draft';

export function getOnboardingDraft(): OnboardingDraft {
  const rawDraft = window.localStorage.getItem(ONBOARDING_DRAFT_KEY);

  if (!rawDraft) {
    return {};
  }

  try {
    return JSON.parse(rawDraft) as OnboardingDraft;
  } catch {
    return {};
  }
}

export function updateOnboardingDraft(partialDraft: OnboardingDraft) {
  const nextDraft = {
    ...getOnboardingDraft(),
    ...partialDraft,
  };

  window.localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(nextDraft));
}

export function clearOnboardingDraft() {
  window.localStorage.removeItem(ONBOARDING_DRAFT_KEY);
}
