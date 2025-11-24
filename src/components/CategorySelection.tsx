import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CategoryApiModel } from '../types/api';
import { fetchCategories } from '../services/api';

interface CategorySelectionProps {
  onCategorySelect: (category: CategoryApiModel) => void;
}

export const CategorySelection = ({ onCategorySelect }: CategorySelectionProps) => {
  const [categories, setCategories] = useState<CategoryApiModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await fetchCategories();

      const whiteGoodsCategory = data.find(cat =>
        cat.name.toLowerCase().includes('hvidevarer') ||
        cat.name.toLowerCase().includes('white goods')
      );

      if (whiteGoodsCategory && whiteGoodsCategory.childCategories) {
        setCategories(whiteGoodsCategory.childCategories);
      } else {
        setCategories(data);
      }
    } catch (err) {
      setError('Kunne ikke indlæse kategorier');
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
            onClick={loadCategories}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Prøv igen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Vælg Produktkategori
        </h1>
        <p className="text-lg text-gray-600">
          Start med at vælge den type hvidevarer, du søger efter
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category) => (
          <button
            key={category.categoryId}
            onClick={() => onCategorySelect(category)}
            className="group p-8 bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border-2 border-transparent hover:border-blue-500"
          >
            {category.logoUrl && (
              <div className="w-24 h-24 mx-auto mb-4 flex items-center justify-center">
                <img
                  src={category.logoUrl}
                  alt={category.name}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            )}
            <h3 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
              {category.name}
            </h3>
          </button>
        ))}
      </div>
    </div>
  );
};
