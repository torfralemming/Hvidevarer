export type SpecOperator = 'equals' | 'gte' | 'lte' | 'gt' | 'lt' | 'oneOf' | 'range';

export interface SpecRule {
  field: string;
  operator: SpecOperator;
  value: number | boolean | number[];
  min?: number;
  max?: number;
  isCritical?: boolean;
  points?: number;
  label: string;
}

export const TAG_RULES: Record<string, SpecRule> = {
  SmallCapacity: {
    field: 'capacity',
    operator: 'oneOf',
    value: [6, 7, 8],
    isCritical: true,
    points: 15,
    label: 'Lille kapacitet (6-8 kg for 1-2 personer)'
  },
  MediumCapacity: {
    field: 'capacity',
    operator: 'gte',
    value: 9,
    isCritical: true,
    points: 15,
    label: 'Medium kapacitet (9+ kg for 3-4 personer)'
  },
  LargeCapacity: {
    field: 'capacity',
    operator: 'gte',
    value: 10.5,
    isCritical: true,
    points: 15,
    label: 'Stor kapacitet (10.5+ kg for 5+ personer)'
  },

  NeedsSilent: {
    field: 'noiseLevel',
    operator: 'lte',
    value: 47,
    isCritical: false,
    points: 12,
    label: 'Meget stille (max 47 dB)'
  },
  PrefersSilent: {
    field: 'noiseLevel',
    operator: 'lte',
    value: 52,
    isCritical: false,
    points: 8,
    label: 'Stille drift (max 52 dB)'
  },

  NeedsEnergyEfficient: {
    field: 'energyConsumption',
    operator: 'lte',
    value: 55,
    isCritical: false,
    points: 10,
    label: 'Meget energieffektiv (max 55 kWh/år)'
  },
  PrefersEnergyEfficient: {
    field: 'energyConsumption',
    operator: 'lte',
    value: 65,
    isCritical: false,
    points: 6,
    label: 'Energieffektiv (max 65 kWh/år)'
  },

  NeedsAquaStop: {
    field: 'hasAquaStop',
    operator: 'equals',
    value: true,
    isCritical: true,
    points: 10,
    label: 'Aquastop lækagebeskyttelse'
  },
  NeedsChildLock: {
    field: 'hasChildLock',
    operator: 'equals',
    value: true,
    isCritical: true,
    points: 10,
    label: 'Børnesikring'
  },
  NeedsSteam: {
    field: 'hasSteamFunction',
    operator: 'equals',
    value: true,
    isCritical: true,
    points: 10,
    label: 'Dampfunktion'
  },
  NeedsQuickWash: {
    field: 'hasQuickWash',
    operator: 'equals',
    value: true,
    isCritical: true,
    points: 10,
    label: 'Hurtigvask program'
  },
  NeedsDelayStart: {
    field: 'hasDelayStart',
    operator: 'equals',
    value: true,
    isCritical: true,
    points: 10,
    label: 'Startudsættelse'
  },

  BudgetLow: {
    field: 'price',
    operator: 'lte',
    value: 3000,
    isCritical: true,
    points: 15,
    label: 'Passer til lavt budget (under 3.000 kr)'
  },
  BudgetMedium: {
    field: 'price',
    operator: 'range',
    value: 0,
    min: 3000,
    max: 6000,
    isCritical: true,
    points: 15,
    label: 'Passer til mellem budget (3.000-6.000 kr)'
  },
  BudgetHigh: {
    field: 'price',
    operator: 'gte',
    value: 6000,
    isCritical: false,
    points: 10,
    label: 'Premium kvalitet (over 6.000 kr)'
  },

  NeedsCompact: {
    field: 'width',
    operator: 'lte',
    value: 55,
    isCritical: true,
    points: 12,
    label: 'Kompakt størrelse (max 55 cm bred)'
  },
  AllowsLarge: {
    field: 'width',
    operator: 'gte',
    value: 60,
    isCritical: false,
    points: 5,
    label: 'Standard størrelse (60+ cm bred)'
  }
};
