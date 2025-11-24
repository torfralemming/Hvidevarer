import { useEffect, useState } from 'react';
import { Loader2, TrendingUp, Euro, Zap, CheckCircle, ChevronLeft, Tags, Bug } from 'lucide-react';
import { EnrichedProductModel, UserTag } from '../types/api';
import { fetchProducts, CDN_HOST } from '../services/api';
import { ProductEnricherService } from '../services/enrichment';
import { cacheEnrichedProducts, getCachedProducts } from '../services/database';

interface ProductResultsProps {
  categoryId: number;
  categoryName: string;
  userTags: UserTag[];
  onBack: () => void;
}

export const ProductResults = ({ categoryId, categoryName, userTags, onBack }: ProductResultsProps) => {
  const [products, setProducts] = useState<EnrichedProductModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('ProductResults: categoryId or userTags changed, fetching products...');
    console.log('CategoryId:', categoryId, 'UserTags:', userTags.length);

    setProducts([]);
    setError(null);
    loadProducts();
  }, [categoryId, userTags]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      console.log('Fetching products for category:', categoryId);
      console.log('User tags:', userTags);

      const data = await fetchProducts(categoryId, 200, 0);
      console.log('Received', data.products.length, 'products from Power.dk API');
      console.log('API response totalProductCount:', data.totalProductCount);

      const allEnrichedProducts = ProductEnricherService.rankProducts(data.products, userTags, 0);
      console.log('After enrichment:', allEnrichedProducts.length, 'products enriched');

      await cacheEnrichedProducts(categoryId, allEnrichedProducts);
      console.log('Cached', allEnrichedProducts.length, 'products to database');

      const topProducts = allEnrichedProducts.slice(0, 10);
      console.log('Showing top', topProducts.length, 'products');

      setProducts(topProducts);
    } catch (err) {
      console.error('Error loading products:', err);
      setError('Kunne ikke indlæse produkter');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={loadProducts}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Prøv igen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <button
        onClick={onBack}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ChevronLeft className="w-5 h-5 mr-1" />
        Start forfra
      </button>

      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Dine Anbefalede Produkter
        </h1>
        <p className="text-lg text-gray-600">
          Baseret på din behovsanalyse for {categoryName}
        </p>
      </div>

      {userTags.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Tags className="w-5 h-5 text-blue-700" />
            <h3 className="font-semibold text-blue-900">Dine søgekriterier:</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {userTags.map((tag, index) => (
              <span
                key={index}
                className="bg-white border border-blue-300 text-blue-800 px-3 py-1.5 rounded-full text-sm font-medium"
              >
                {tag.key}: {tag.value}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {products.map((product, index) => (
          <ProductCard key={product.productId} product={product} rank={index + 1} />
        ))}
      </div>
    </div>
  );
};

const ProductCard = ({ product, rank }: { product: EnrichedProductModel; rank: number }) => {
  const savings = product.previousPrice ? product.previousPrice - product.price : 0;
  const savingsPercent = product.previousPrice
    ? Math.round((savings / product.previousPrice) * 100)
    : 0;

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      <div className="relative">
        {rank === 1 && (
          <div className="absolute top-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center z-10">
            <TrendingUp className="w-4 h-4 mr-1" />
            Bedste Match
          </div>
        )}

        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
          <div className="bg-blue-600 text-white px-3 py-2 rounded-lg font-bold text-lg">
            {product.matchScore}%
          </div>
          {product.matchedTagsCount !== undefined && product.totalTagsCount !== undefined && (
            <div className="bg-green-600 text-white px-3 py-2 rounded-lg font-semibold text-sm flex items-center gap-1">
              <Tags className="w-4 h-4" />
              {product.matchedTagsCount}/{product.totalTagsCount}
            </div>
          )}
        </div>

        <div className="bg-gray-100 p-8 flex items-center justify-center min-h-[250px]">
          {product.productImage?.basePath ? (
            <img
              src={product.productImage.basePath.startsWith('http')
                ? product.productImage.basePath
                : `${CDN_HOST}${product.productImage.basePath.startsWith('/') ? '' : '/'}${product.productImage.basePath}`}
              alt={product.title}
              className="max-w-full max-h-[200px] object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                if (placeholder) placeholder.style.display = 'flex';
              }}
            />
          ) : null}
          <div className="w-32 h-32 bg-gray-300 rounded-lg flex items-center justify-center text-gray-500 text-sm" style={{ display: product.productImage?.basePath ? 'none' : 'flex' }}>
            Intet billede
          </div>
        </div>
      </div>

      <div className="p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-3">{product.title}</h3>

        <div className="flex items-baseline gap-3 mb-4">
          <span className="text-3xl font-bold text-gray-900">
            {product.price.toLocaleString('da-DK')} kr
          </span>
          {product.previousPrice && (
            <div className="flex items-center gap-2">
              <span className="text-lg text-gray-500 line-through">
                {product.previousPrice.toLocaleString('da-DK')} kr
              </span>
              <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-sm font-semibold">
                Spar {savingsPercent}%
              </span>
            </div>
          )}
        </div>

        {product.matchedFeatures && product.matchedFeatures.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
              <CheckCircle className="w-4 h-4 mr-1 text-green-600" />
              Matcher dine behov:
            </h4>
            <ul className="space-y-1">
              {product.matchedFeatures.map((feature, idx) => (
                <li key={idx} className="text-sm text-gray-600 flex items-start">
                  <span className="text-green-600 mr-2">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t pt-4 mt-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Specifikationer:</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {product.enrichedSpecs.capacity && (
              <div>
                <span className="text-gray-600">Kapacitet:</span>
                <span className="ml-1 font-medium">{product.enrichedSpecs.capacity} kg</span>
              </div>
            )}
            {product.enrichedSpecs.noiseLevel && (
              <div>
                <span className="text-gray-600">Støjniveau:</span>
                <span className="ml-1 font-medium">{product.enrichedSpecs.noiseLevel} dB</span>
              </div>
            )}
            {product.enrichedSpecs.spinSpeed && (
              <div>
                <span className="text-gray-600">Centrifugering:</span>
                <span className="ml-1 font-medium">{product.enrichedSpecs.spinSpeed} omdr/min</span>
              </div>
            )}
            {product.energyClass && (
              <div>
                <span className="text-gray-600">Energiklasse:</span>
                <span className="ml-1 font-medium">{product.energyClass}</span>
              </div>
            )}
            {product.enrichedSpecs.energyConsumption && (
              <div>
                <span className="text-gray-600">Forbrug:</span>
                <span className="ml-1 font-medium">{product.enrichedSpecs.energyConsumption} kWh/år</span>
              </div>
            )}
            {product.enrichedSpecs.washPrograms && (
              <div>
                <span className="text-gray-600">Programmer:</span>
                <span className="ml-1 font-medium">{product.enrichedSpecs.washPrograms} stk</span>
              </div>
            )}
          </div>
        </div>

        {product.enrichedSpecs && (
          <div className="border-t pt-4 mt-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Funktioner:</h4>
            <div className="flex flex-wrap gap-2">
              {product.enrichedSpecs.hasAquaStop && (
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                  Aquastop
                </span>
              )}
              {product.enrichedSpecs.hasChildLock && (
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                  Børnesikring
                </span>
              )}
              {product.enrichedSpecs.hasSteamFunction && (
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                  Dampfunktion
                </span>
              )}
              {product.enrichedSpecs.hasQuickWash && (
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                  Hurtigvask
                </span>
              )}
              {product.enrichedSpecs.hasDelayStart && (
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs">
                  Startudsættelse
                </span>
              )}
            </div>
          </div>
        )}

        {product.stockCount !== undefined && (
          <div className="mt-4">
            {product.stockCount > 0 ? (
              <p className="text-sm text-green-600 font-medium">
                ✓ {product.stockCount} stk. på lager
              </p>
            ) : (
              <p className="text-sm text-red-600 font-medium">
                Ikke på lager
              </p>
            )}
          </div>
        )}

        {product.debugInfo && product.debugInfo.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
              <Bug className="w-4 h-4 mr-1 text-purple-600" />
              Debug Info - Detected Specs:
            </h4>
            <div className="flex flex-wrap gap-2">
              {product.debugInfo.map((info, idx) => (
                <span key={idx} className="bg-purple-50 text-purple-700 px-2 py-1 rounded text-xs font-mono">
                  {info}
                </span>
              ))}
            </div>
            {product.debugInfo.length === 0 && (
              <p className="text-xs text-gray-500 italic">No specs detected - using fallback values</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
