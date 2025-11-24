import { useState } from 'react';
import { CategorySelection } from './components/CategorySelection';
import { NeedsWizard } from './components/NeedsWizard';
import { ProductResults } from './components/ProductResults';
import { AdminPanel } from './components/AdminPanel';
import { CategoryApiModel, UserTag } from './types/api';
import { Settings } from 'lucide-react';

type AppView = 'categories' | 'wizard' | 'results' | 'admin';

function App() {
  const [view, setView] = useState<AppView>('categories');
  const [selectedCategory, setSelectedCategory] = useState<CategoryApiModel | null>(null);
  const [userTags, setUserTags] = useState<UserTag[]>([]);

  const handleCategorySelect = (category: CategoryApiModel) => {
    setSelectedCategory(category);
    setView('wizard');
  };

  const handleWizardComplete = (tags: UserTag[]) => {
    setUserTags(tags);
    setView('results');
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setUserTags([]);
    setView('categories');
  };

  const handleBackToWizard = () => {
    setUserTags([]);
    setView('wizard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Power Sales Assistant
              </h1>
              <span className="ml-3 text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                Hvidevarer
              </span>
            </div>
            {view !== 'admin' && (
              <button
                onClick={() => setView('admin')}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                title="Admin Panel"
              >
                <Settings className="w-5 h-5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'categories' && (
          <CategorySelection onCategorySelect={handleCategorySelect} />
        )}

        {view === 'wizard' && selectedCategory && (
          <NeedsWizard
            categoryId={selectedCategory.categoryId}
            categoryName={selectedCategory.name}
            onComplete={handleWizardComplete}
            onBack={handleBackToCategories}
          />
        )}

        {view === 'results' && selectedCategory && (
          <ProductResults
            categoryId={selectedCategory.categoryId}
            categoryName={selectedCategory.name}
            userTags={userTags}
            onBack={handleBackToCategories}
          />
        )}

        {view === 'admin' && (
          <AdminPanel onBack={handleBackToCategories} />
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-600 text-sm">
            Power Sales Assistant - Hjælper dig med at finde det perfekte produkt
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
