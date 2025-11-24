export interface Question {
  id: string;
  text: string;
  type: 'single' | 'multiple' | 'range';
  options?: QuestionOption[];
  rangeConfig?: {
    min: number;
    max: number;
    step: number;
    unit: string;
  };
}

export interface FilterTag {
  filterKey: string;
  filterValue: string | number;
}

export interface QuestionOption {
  label: string;
  value: string;
  tags: (string | FilterTag)[];
  searchKeywords?: string[];
}

export const questions: Question[] = [
  {
    id: 'household_size',
    text: 'Hvor mange personer er der i husstanden?',
    type: 'single',
    options: [
      { label: '1-2 personer', value: '1-2', tags: ['SmallCapacity'], searchKeywords: ['6 kg', '7 kg'] },
      { label: '3-4 personer', value: '3-4', tags: ['MediumCapacity'], searchKeywords: ['8 kg', '9 kg'] },
      { label: '5+ personer', value: '5+', tags: ['LargeCapacity'], searchKeywords: ['10 kg', '11 kg'] }
    ]
  },
  {
    id: 'noise_importance',
    text: 'Er støjniveau vigtigt for dig?',
    type: 'single',
    options: [
      { label: 'Ja, meget vigtigt', value: 'very_important', tags: ['NeedsSilent'] },
      { label: 'Lidt vigtigt', value: 'somewhat_important', tags: ['PrefersSilent'] },
      { label: 'Ikke vigtigt', value: 'not_important', tags: [] }
    ]
  },
  {
    id: 'energy_efficiency',
    text: 'Hvor vigtigt er energieffektivitet?',
    type: 'single',
    options: [
      { label: 'Meget vigtigt', value: 'very_important', tags: ['NeedsEnergyEfficient'] },
      { label: 'Lidt vigtigt', value: 'somewhat_important', tags: ['PrefersEnergyEfficient'] },
      { label: 'Ikke vigtigt', value: 'not_important', tags: [] }
    ]
  },
  {
    id: 'special_features',
    text: 'Hvilke funktioner er vigtige for dig?',
    type: 'multiple',
    options: [
      { label: 'Aquastop (lækagebeskyttelse)', value: 'aquastop', tags: ['NeedsAquaStop'], searchKeywords: ['aquastop', 'aqua stop'] },
      { label: 'Børnesikring', value: 'child_lock', tags: ['NeedsChildLock'], searchKeywords: ['børnesikring', 'child lock'] },
      { label: 'Dampfunktion', value: 'steam', tags: ['NeedsSteam'], searchKeywords: ['damp', 'steam'] },
      { label: 'Hurtigvask', value: 'quick_wash', tags: ['NeedsQuickWash'], searchKeywords: ['hurtigvask', 'quick wash', 'speed'] },
      { label: 'Startudsættelse', value: 'delay_start', tags: ['NeedsDelayStart'], searchKeywords: ['startudsættelse', 'delay start', 'timer'] }
    ]
  },
  {
    id: 'budget',
    text: 'Hvad er dit budget?',
    type: 'single',
    options: [
      { label: 'Under 3.000 kr', value: 'low', tags: ['BudgetLow'] },
      { label: '3.000 - 6.000 kr', value: 'medium', tags: ['BudgetMedium'] },
      { label: 'Over 6.000 kr', value: 'high', tags: ['BudgetHigh'] }
    ]
  },
  {
    id: 'space_constraint',
    text: 'Har du pladsudfordringer?',
    type: 'single',
    options: [
      { label: 'Ja, skal være kompakt', value: 'compact', tags: ['NeedsCompact'] },
      { label: 'Normal størrelse', value: 'normal', tags: [] },
      { label: 'Plads til stor maskine', value: 'large', tags: ['AllowsLarge'] }
    ]
  }
];
