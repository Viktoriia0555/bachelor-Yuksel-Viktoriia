const recipeTagLabelKeys: Record<string, string> = {
  balanced: 'filters.options.balanced',
  dairy: 'filters.options.dairy',
  'dairy-free': 'filters.options.dairyFree',
  'eat healthy': 'filters.options.eatHealthy',
  eggs: 'filters.options.eggs',
  fish: 'filters.options.fish',
  'gain weight': 'filters.options.gainWeight',
  gluten: 'filters.options.gluten',
  'gluten-free': 'filters.options.glutenFree',
  'high-protein': 'filters.options.highProtein',
  'lose weight': 'filters.options.loseWeight',
  'low-carb': 'filters.options.lowCarb',
  'maintain weight': 'filters.options.maintainWeight',
  nuts: 'filters.options.nuts',
  pescatarian: 'filters.options.pescatarian',
  soy: 'filters.options.soy',
  vegan: 'filters.options.vegan',
  vegetarian: 'filters.options.vegetarian',
  wheat: 'filters.options.wheat',
};

export function getRecipeTagLabel(tag: string, translate: (key: string) => string) {
  const labelKey = recipeTagLabelKeys[tag];
  return labelKey ? translate(labelKey) : tag;
}
