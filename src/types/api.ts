export interface CategoryApiModel {
  categoryId: number;
  name: string;
  shortName?: string;
  url?: string;
  logoUrl?: string;
  sortValue?: number;
  childCategories?: CategoryApiModel[];
}

export interface ProductListWrapperWebApiModel {
  products: ProductWebApiModel[];
  totalProductCount: number;
  pageSize: number;
}

export interface ProductWebApiModel {
  productId: number;
  title: string;
  price: number;
  previousPrice?: number;
  salesArguments?: string;
  productImage?: {
    basePath: string;
  };
  specs?: any;
  stockCount?: number;
  energyClass?: string;
}

export interface EnrichedProductModel extends ProductWebApiModel {
  enrichedSpecs: {
    capacity?: number;
    noiseLevel?: number;
    energyConsumption?: number;
    hasAquaStop?: boolean;
    hasChildLock?: boolean;
    hasSteamFunction?: boolean;
    hasQuickWash?: boolean;
    hasDelayStart?: boolean;
    hasAutoDose?: boolean;
    hasCutleryTray?: boolean;
    hasNoFrost?: boolean;
    width?: number;
    height?: number;
    depth?: number;
    spinSpeed?: number;
    washPrograms?: number;
  };
  matchScore?: number;
  matchedFeatures?: string[];
  matchedTagsCount?: number;
  totalTagsCount?: number;
  debugInfo?: string[];
}

export interface UserTag {
  key: string;
  value: any;
}
