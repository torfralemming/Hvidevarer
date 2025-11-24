export interface PowerFilter {
  name: string;
  apiKey: string;
  values: (string | number)[];
}

export interface CategoryFilters {
  [categoryId: number]: {
    categoryName: string;
    filters: PowerFilter[];
  };
}

export const POWER_FILTERS: CategoryFilters = {
  100: {
    categoryName: 'Vaskemaskiner',
    filters: [
      {
        name: 'Energiklasse',
        apiKey: 'Energiklasse',
        values: ['A', 'B', 'C', 'D', 'E', 'F', 'G']
      },
      {
        name: 'Mærke',
        apiKey: 'Mærke',
        values: [
          'AEG',
          'Bosch',
          'Electrolux',
          'Gorenje',
          'Grundig',
          'Hisense',
          'LG',
          'Point',
          'Samsung',
          'Senz',
          'Siemens',
          'Smeg',
          'Whirlpool'
        ]
      },
      {
        name: 'Kapacitet (kg)',
        apiKey: 'Kapacitet (kg)',
        values: [6, 7, 8, 9, 10, 11, 12]
      },
      {
        name: 'Omdrejninger per minut',
        apiKey: 'Omdrejninger per minut',
        values: [1000, 1200, 1400, 1600, 1800]
      },
      {
        name: 'Kulfri motor',
        apiKey: 'Kulfri motor',
        values: ['Ja', 'Nej']
      },
      {
        name: 'Automatisk sæbedosering',
        apiKey: 'Automatisk sæbedosering',
        values: ['Ja', 'Nej']
      },
      {
        name: 'Dampfunktion',
        apiKey: 'Dampfunktion',
        values: ['Ja', 'Nej']
      },
      {
        name: 'Wi-Fi',
        apiKey: 'Wi-Fi',
        values: ['Ja', 'Nej']
      },
      {
        name: 'Farve',
        apiKey: 'Farve',
        values: ['Hvid', 'Sort', 'Sølv']
      },
      {
        name: 'Bredde (mm)',
        apiKey: 'Bredde (mm)',
        values: [45, 50, 55, 60, 65, 70]
      },
      {
        name: 'Dybde (mm)',
        apiKey: 'Dybde (mm)',
        values: [40, 45, 50, 55, 60, 65]
      }
    ]
  }
};

export const getFiltersForCategory = (categoryId: number): PowerFilter[] => {
  return POWER_FILTERS[categoryId]?.filters || [];
};
