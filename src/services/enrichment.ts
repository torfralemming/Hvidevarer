import { ProductWebApiModel, EnrichedProductModel, UserTag } from '../types/api';
import { TAG_RULES, SpecRule } from '../config/tagRules';

type ProductSpecs = EnrichedProductModel['enrichedSpecs'];

export class ProductEnricherService {
  static enrichProduct(product: ProductWebApiModel): EnrichedProductModel {
    // First, try to use specs from product.specs (from Supabase)
    const dbSpecs = product.specs || {};

    // Then fall back to extracting from text
    const parsedSpecs = this.extractSpecsFromText(product);
    const seed = product.productId;

    const enrichedSpecs = {
      capacity: dbSpecs.capacity ?? parsedSpecs.capacity ?? this.getCapacity(seed),
      noiseLevel: dbSpecs.noiseLevel ?? parsedSpecs.noiseLevel ?? this.getNoiseLevel(seed),
      energyConsumption: dbSpecs.energyConsumption ?? parsedSpecs.energyConsumption ?? this.getEnergyConsumption(seed),
      hasAquaStop: dbSpecs.hasAquaStop ?? parsedSpecs.hasAquaStop ?? this.hasFeature(seed, 0.6),
      hasChildLock: dbSpecs.hasChildLock ?? parsedSpecs.hasChildLock ?? this.hasFeature(seed, 0.7),
      hasSteamFunction: dbSpecs.hasSteamFunction ?? parsedSpecs.hasSteamFunction ?? this.hasFeature(seed, 0.4),
      hasQuickWash: dbSpecs.hasQuickWash ?? parsedSpecs.hasQuickWash ?? this.hasFeature(seed, 0.8),
      hasDelayStart: dbSpecs.hasDelayStart ?? parsedSpecs.hasDelayStart ?? this.hasFeature(seed, 0.9),
      hasAutoDose: dbSpecs.hasAutoDose ?? parsedSpecs.hasAutoDose ?? false,
      hasCutleryTray: dbSpecs.hasCutleryTray ?? parsedSpecs.hasCutleryTray ?? false,
      hasNoFrost: dbSpecs.hasNoFrost ?? parsedSpecs.hasNoFrost ?? false,
      width: dbSpecs.width ?? parsedSpecs.width ?? this.getDimension(seed, 60, 5),
      height: dbSpecs.height ?? parsedSpecs.height ?? this.getDimension(seed, 85, 10),
      depth: dbSpecs.depth ?? parsedSpecs.depth ?? this.getDimension(seed, 60, 5),
      spinSpeed: dbSpecs.spinSpeed ?? parsedSpecs.spinSpeed ?? this.getSpinSpeed(seed),
      washPrograms: dbSpecs.washPrograms ?? parsedSpecs.washPrograms ?? this.getWashPrograms(seed)
    };

    return {
      ...product,
      enrichedSpecs,
      debugInfo: parsedSpecs.debugInfo
    };
  }

  private static normalizeText(text: string): string {
    if (!text) return '';

    return text
      .replace(/<[^>]*>/g, '')
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .trim();
  }

  private static extractSpecsFromText(product: ProductWebApiModel): Partial<EnrichedProductModel['enrichedSpecs']> & { debugInfo?: string[] } {
    const title = product.title || '';
    const salesArgs = product.salesArguments || '';

    const normalizedTitle = this.normalizeText(title);
    const normalizedSalesArgs = this.normalizeText(salesArgs);
    const combinedText = `${normalizedTitle} ${normalizedSalesArgs}`;

    console.log('=== EXTRACTION DEBUG ===');
    console.log('Product:', product.title);
    console.log('Original salesArgs:', salesArgs);
    console.log('Normalized combined:', combinedText);

    const debugInfo: string[] = [];
    const specs: Partial<EnrichedProductModel['enrichedSpecs']> = {};

    const capacityMatch = combinedText.match(/(\d+[.,]?\d*)\s*(kg|kapacitet)/i);
    if (capacityMatch) {
      const value = parseFloat(capacityMatch[1].replace(',', '.'));
      specs.capacity = value;
      const source = normalizedTitle.includes(capacityMatch[0].toLowerCase()) ? 'Title' : 'Sales Args';
      debugInfo.push(`${value}kg (${source})`);
      console.log('✓ Capacity found:', value, 'kg from', source);
    } else {
      console.log('✗ No capacity found');
    }

    const spinSpeedMatch = combinedText.match(/(\d{3,4})\s*(omdr|rpm|o\/min)/i);
    if (spinSpeedMatch) {
      const value = parseInt(spinSpeedMatch[1]);
      specs.spinSpeed = value;
      const source = normalizedTitle.includes(spinSpeedMatch[0].toLowerCase()) ? 'Title' : 'Sales Args';
      debugInfo.push(`${value} omdr (${source})`);
      console.log('✓ Spin speed found:', value, 'omdr from', source);
    } else {
      console.log('✗ No spin speed found');
    }

    const noiseLevelMatches = Array.from(combinedText.matchAll(/(\d{2})\s*db/gi));
    if (noiseLevelMatches.length > 0) {
      const noiseLevels = noiseLevelMatches.map(m => parseInt(m[1]));
      const lowestNoise = Math.min(...noiseLevels);
      specs.noiseLevel = lowestNoise;
      debugInfo.push(`${lowestNoise} dB (lowest of ${noiseLevels.length} found)`);
    }

    const energyClassMatch = combinedText.match(/(energiklasse|energi)\s*([a-g])/i);
    if (energyClassMatch) {
      const energyClass = energyClassMatch[2].toUpperCase();
      debugInfo.push(`Energy Class ${energyClass}`);
    }

    if (combinedText.includes('damp') || combinedText.includes('steam')) {
      specs.hasSteamFunction = true;
      debugInfo.push('Damp/Steam');
    }

    if (combinedText.includes('autodos') || combinedText.includes('i-dos') || combinedText.includes('dosering')) {
      specs.hasAutoDose = true;
      debugInfo.push('AutoDose');
    }

    if (combinedText.includes('bestikbakke') || combinedText.includes('øverste kurv')) {
      specs.hasCutleryTray = true;
      debugInfo.push('Bestikbakke');
    }

    if (combinedText.includes('nofrost') || combinedText.includes('no-frost')) {
      specs.hasNoFrost = true;
      debugInfo.push('NoFrost');
    }

    if (combinedText.includes('aquastop') || combinedText.includes('aqua stop')) {
      specs.hasAquaStop = true;
      debugInfo.push('AquaStop');
    }

    if (combinedText.includes('børnesikring') || combinedText.includes('child lock')) {
      specs.hasChildLock = true;
      debugInfo.push('Børnesikring');
    }

    if (combinedText.includes('hurtigvask') || combinedText.includes('quick wash')) {
      specs.hasQuickWash = true;
      debugInfo.push('Hurtigvask');
    }

    if (combinedText.includes('startudsættelse') || combinedText.includes('delay start') || combinedText.includes('udsættelse')) {
      specs.hasDelayStart = true;
      debugInfo.push('Startudsættelse');
    }

    console.log('Final extracted specs:', specs);
    console.log('Debug info:', debugInfo);
    console.log('========================');

    return { ...specs, debugInfo };
  }


  private static getCapacity(seed: number): number {
    const capacities = [6, 7, 8, 9, 10, 11];
    return capacities[seed % capacities.length];
  }

  private static getNoiseLevel(seed: number): number {
    const noiseLevels = [42, 45, 47, 49, 52, 54];
    return noiseLevels[seed % noiseLevels.length];
  }

  private static getEnergyConsumption(seed: number): number {
    const consumptions = [48, 52, 56, 60, 65, 70];
    return consumptions[seed % consumptions.length];
  }

  private static hasFeature(seed: number, probability: number): boolean {
    return ((seed * 7) % 100) / 100 < probability;
  }

  private static getDimension(seed: number, base: number, variance: number): number {
    return base + ((seed * 3) % (variance * 2)) - variance;
  }

  private static getSpinSpeed(seed: number): number {
    const speeds = [1200, 1400, 1600];
    return speeds[seed % speeds.length];
  }

  private static getWashPrograms(seed: number): number {
    return 10 + (seed % 6);
  }

  private static evaluateRule(rule: SpecRule, specs: ProductSpecs, price: number): boolean {
    const fieldValue = rule.field === 'price' ? price : specs[rule.field as keyof ProductSpecs];

    switch (rule.operator) {
      case 'equals':
        return fieldValue === rule.value;

      case 'gte':
        return typeof fieldValue === 'number' && typeof rule.value === 'number' && fieldValue >= rule.value;

      case 'lte':
        return typeof fieldValue === 'number' && typeof rule.value === 'number' && fieldValue <= rule.value;

      case 'gt':
        return typeof fieldValue === 'number' && typeof rule.value === 'number' && fieldValue > rule.value;

      case 'lt':
        return typeof fieldValue === 'number' && typeof rule.value === 'number' && fieldValue < rule.value;

      case 'oneOf':
        if (Array.isArray(rule.value)) {
          return rule.value.includes(fieldValue as number);
        }
        return false;

      case 'range':
        return typeof fieldValue === 'number' &&
               rule.min !== undefined &&
               rule.max !== undefined &&
               fieldValue >= rule.min &&
               fieldValue <= rule.max;

      default:
        return false;
    }
  }

  private static formatMatchedFeature(rule: SpecRule, specs: ProductSpecs, price: number): string {
    const fieldValue = rule.field === 'price' ? price : specs[rule.field as keyof ProductSpecs];

    if (rule.field === 'noiseLevel' && typeof fieldValue === 'number') {
      return `${rule.label} (${fieldValue} dB)`;
    }
    if (rule.field === 'spinSpeed' && typeof fieldValue === 'number') {
      return `${rule.label} (${fieldValue} omdr)`;
    }
    if (rule.field === 'capacity' && typeof fieldValue === 'number') {
      return `${rule.label} (${fieldValue} kg)`;
    }
    if (rule.field === 'price' && typeof fieldValue === 'number') {
      return `${rule.label} (${fieldValue} kr)`;
    }
    if (typeof fieldValue === 'number') {
      return `${rule.label} (${fieldValue})`;
    }
    return rule.label;
  }

  private static getTagWeight(rule: SpecRule): number {
    return rule.points || 10;
  }

  static calculateMatchScore(product: EnrichedProductModel, userTags: UserTag[]): EnrichedProductModel {
    let score = 0;
    let maxScore = 0;
    const matchedFeatures: string[] = [];
    let matchedTagsCount = 0;
    let totalTagsCount = 0;

    userTags.forEach(tag => {
      const rule = TAG_RULES[tag.key];

      if (!rule) {
        return;
      }

      totalTagsCount++;
      const weight = this.getTagWeight(rule);
      maxScore += weight;

      const isMatch = this.evaluateRule(rule, product.enrichedSpecs, product.price);

      if (isMatch) {
        score += weight;
        matchedTagsCount++;
        matchedFeatures.push(this.formatMatchedFeature(rule, product.enrichedSpecs, product.price));
      }
    });

    const matchScore = maxScore > 0 ? Math.round((score / maxScore) * 100) : 30;

    return {
      ...product,
      matchScore,
      matchedFeatures,
      matchedTagsCount,
      totalTagsCount
    };
  }

  static rankProducts(products: ProductWebApiModel[], userTags: UserTag[], minMatchScore: number = 0): EnrichedProductModel[] {
    const enrichedProducts = products.map(p => this.enrichProduct(p));

    const realTags = userTags.filter(tag => tag.key !== 'SearchKeywords');

    const scoredProducts = enrichedProducts.map(p => this.calculateMatchScore(p, realTags));

    const filteredProducts = scoredProducts.filter(p => {
      const score = p.matchScore || 0;
      return score >= minMatchScore;
    });

    return filteredProducts.sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return (b.matchScore || 0) - (a.matchScore || 0);
      }
      return a.price - b.price;
    });
  }
}
