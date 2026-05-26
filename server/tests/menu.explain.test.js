const {
  createFallbackWeeklyMenuExplanation,
  buildWeeklyMenuExplanation,
  setWeeklyMenuExplanationProvider,
  resetWeeklyMenuExplanationProvider
} = require('../services/aiMenuService');

describe('weekly menu explanation service', () => {
  afterEach(() => {
    resetWeeklyMenuExplanationProvider();
    jest.clearAllMocks();
  });

  it('should return a fallback explanation for an empty menu', async () => {
    const result = await buildWeeklyMenuExplanation({
      days: [
        {
          dayName: 'Monday',
          slots: [{ recipe: null }]
        }
      ]
    });

    expect(result).toEqual({
      explanation: 'The weekly menu is still empty, so no meaningful summary can be generated yet.'
    });
  });

  it('should build a readable fallback explanation for a filled menu', () => {
    const result = createFallbackWeeklyMenuExplanation({
      days: [
        {
          dayName: 'Monday',
          slots: [
            { recipe: { title: 'Oat Bowl', calories: 350 } },
            { recipe: null }
          ]
        },
        {
          dayName: 'Tuesday',
          slots: [
            { recipe: { title: 'Veggie Wrap', calories: 420 } }
          ]
        }
      ]
    });

    expect(result.explanation).toContain('2 planned meals');
    expect(result.explanation).toContain('Monday: Oat Bowl');
    expect(result.explanation).toContain('Tuesday: Veggie Wrap');
  });

  it('should build a Ukrainian fallback explanation when Ukrainian is requested', () => {
    const result = createFallbackWeeklyMenuExplanation({
      days: [
        {
          dayName: 'Понеділок',
          slots: [{ recipe: { title: 'Вівсяна каша', calories: 350 } }]
        }
      ]
    }, 'uk');

    expect(result.explanation).toContain('кількість запланованих прийомів їжі: 1');
    expect(result.explanation).toContain('Вівсяна каша');
  });

  it('should use an injected provider instead of the fallback implementation', async () => {
    const provider = jest.fn().mockResolvedValue({
      explanation: 'Mocked explanation for the test.'
    });

    setWeeklyMenuExplanationProvider(provider);

    const menuView = {
      days: [
        {
          dayName: 'Monday',
          slots: [{ recipe: { title: 'Mock Dish', calories: 300 } }]
        }
      ]
    };

    const result = await buildWeeklyMenuExplanation(menuView);

    expect(provider).toHaveBeenCalledTimes(1);
    expect(provider).toHaveBeenCalledWith(menuView);
    expect(result).toEqual({
      explanation: 'Mocked explanation for the test.'
    });
  });
});
