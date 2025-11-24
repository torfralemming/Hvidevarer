import { useState, useEffect } from 'react';
import { ChevronLeft, Plus, Trash2, Edit2, Save, Loader2, X } from 'lucide-react';
import { Question, FilterTag } from '../data/questions';
import { fetchCategories } from '../services/api';
import { CategoryApiModel } from '../types/api';
import { getAllCategoriesWithQuestions, saveQuestion, deleteQuestion, ensureCategoryExists } from '../services/database';
import { getFiltersForCategory, PowerFilter } from '../config/powerFilters';

interface AdminPanelProps {
  onBack: () => void;
}

export const AdminPanel = ({ onBack }: AdminPanelProps) => {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<CategoryApiModel[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [questionsMap, setQuestionsMap] = useState<Map<number, Question[]>>(new Map());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'addTag' | 'editOption' | 'addOption' | null;
    questionId: string | null;
    optionValue: string | null;
    inputValue: string;
    inputValue2?: string;
    availableFilters?: PowerFilter[];
    selectedFilterValues?: (string | number)[];
  }>({
    isOpen: false,
    type: null,
    questionId: null,
    optionValue: null,
    inputValue: '',
    inputValue2: '',
    availableFilters: [],
    selectedFilterValues: []
  });

  useEffect(() => {
    if (isAuthenticated) {
      loadCategoriesAndQuestions();
    }
  }, [isAuthenticated]);

  const loadCategoriesAndQuestions = async () => {
    setLoading(true);
    try {
      const categoriesData = await fetchCategories();

      const whiteGoodsCategory = categoriesData.find(cat =>
        cat.name.toLowerCase().includes('hvidevarer')
      );

      const categoryList = whiteGoodsCategory?.childCategories || categoriesData;
      setCategories(categoryList);

      for (const cat of categoryList) {
        await ensureCategoryExists(cat.categoryId, cat.name);
      }

      const questionsData = await getAllCategoriesWithQuestions();
      setQuestionsMap(questionsData);

      if (categoryList.length > 0) {
        setSelectedCategoryId(categoryList[0].categoryId);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    if (password === 'Behov') {
      setIsAuthenticated(true);
    } else {
      alert('Forkert kode!');
    }
  };

  const getCurrentQuestions = (): Question[] => {
    if (!selectedCategoryId) return [];
    return questionsMap.get(selectedCategoryId) || [];
  };

  const updateCurrentQuestions = (newQuestions: Question[]) => {
    if (!selectedCategoryId) return;
    const newMap = new Map(questionsMap);
    newMap.set(selectedCategoryId, newQuestions);
    setQuestionsMap(newMap);
  };

  const handleSaveQuestion = async (questionId: string, newText: string) => {
    if (!selectedCategoryId) return;

    const questions = getCurrentQuestions();
    const questionIndex = questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) return;

    const updatedQuestions = questions.map(q => {
      if (q.id !== questionId) return q;
      return { ...q, text: newText };
    });

    updateCurrentQuestions(updatedQuestions);

    const success = await saveQuestion(
      selectedCategoryId,
      updatedQuestions[questionIndex],
      questionIndex
    );

    if (success) {
      setSaveStatus('Gemt!');
      setTimeout(() => setSaveStatus(''), 2000);
    } else {
      setSaveStatus('Fejl ved gemning');
      setTimeout(() => setSaveStatus(''), 3000);
    }

    setEditingId(null);
  };

  const handleAddTag = (questionId: string, optionValue: string) => {
    const filters = selectedCategoryId ? getFiltersForCategory(selectedCategoryId) : [];
    setModalState({
      isOpen: true,
      type: 'addTag',
      questionId,
      optionValue,
      inputValue: '',
      availableFilters: filters,
      selectedFilterValues: []
    });
  };

  const handleModalSubmit = async () => {
    const { type, questionId, optionValue, inputValue, inputValue2, selectedFilterValues } = modalState;
    if (!questionId || !inputValue.trim()) return;

    const questions = getCurrentQuestions();

    if (type === 'addTag' && optionValue) {
      if (!selectedFilterValues || selectedFilterValues.length === 0) {
        alert('Vælg mindst én filterværdi');
        return;
      }

      const updatedQuestions = questions.map(q => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: q.options?.map(opt => {
            if (opt.value !== optionValue) return opt;
            const newTags = selectedFilterValues.map(filterValue => ({
              filterKey: inputValue.trim(),
              filterValue
            }));
            return {
              ...opt,
              tags: [...opt.tags, ...newTags]
            };
          })
        };
      });

      updateCurrentQuestions(updatedQuestions);
      await autoSaveQuestion(questionId, updatedQuestions);
    } else if (type === 'editOption' && optionValue) {
      const updatedQuestions = questions.map(q => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: q.options?.map(opt => {
            if (opt.value !== optionValue) return opt;
            return {
              ...opt,
              label: inputValue.trim()
            };
          })
        };
      });

      updateCurrentQuestions(updatedQuestions);
      await autoSaveQuestion(questionId, updatedQuestions);
    } else if (type === 'addOption') {
      if (!inputValue2?.trim()) return;

      const updatedQuestions = questions.map(q => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: [
            ...(q.options || []),
            {
              label: inputValue.trim(),
              value: inputValue2.trim(),
              tags: []
            }
          ]
        };
      });

      updateCurrentQuestions(updatedQuestions);
      await autoSaveQuestion(questionId, updatedQuestions);
    }

    setModalState({
      isOpen: false,
      type: null,
      questionId: null,
      optionValue: null,
      inputValue: '',
      inputValue2: ''
    });
  };

  const handleRemoveTag = (questionId: string, optionValue: string, tagIndex: number) => {
    const questions = getCurrentQuestions();
    const updatedQuestions = questions.map(q => {
      if (q.id !== questionId) return q;
      return {
        ...q,
        options: q.options?.map(opt => {
          if (opt.value !== optionValue) return opt;
          return {
            ...opt,
            tags: opt.tags.filter((_, idx) => idx !== tagIndex)
          };
        })
      };
    });

    updateCurrentQuestions(updatedQuestions);
    autoSaveQuestion(questionId, updatedQuestions);
  };

  const handleEditOption = (questionId: string, optionValue: string, currentLabel: string) => {
    setModalState({
      isOpen: true,
      type: 'editOption',
      questionId,
      optionValue,
      inputValue: currentLabel,
      inputValue2: ''
    });
  };

  const handleAddOption = (questionId: string) => {
    setModalState({
      isOpen: true,
      type: 'addOption',
      questionId,
      optionValue: null,
      inputValue: '',
      inputValue2: ''
    });
  };

  const autoSaveQuestion = async (questionId: string, questions: Question[]) => {
    if (!selectedCategoryId) return;

    const question = questions.find(q => q.id === questionId);
    const questionIndex = questions.findIndex(q => q.id === questionId);
    if (!question || questionIndex === -1) return;

    await saveQuestion(selectedCategoryId, question, questionIndex);
  };

  const handleAddQuestion = () => {
    if (!selectedCategoryId) return;

    const newId = `question_${Date.now()}`;
    const newQuestion: Question = {
      id: newId,
      text: 'Nyt spørgsmål',
      type: 'single',
      options: [
        { label: 'Option 1', value: 'option1', tags: [] },
        { label: 'Option 2', value: 'option2', tags: [] }
      ]
    };

    const questions = getCurrentQuestions();
    const updatedQuestions = [...questions, newQuestion];
    updateCurrentQuestions(updatedQuestions);

    saveQuestion(selectedCategoryId, newQuestion, updatedQuestions.length - 1);
    setEditingId(newId);
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!selectedCategoryId) return;
    if (!confirm('Er du sikker på at du vil slette dette spørgsmål?')) return;

    const questions = getCurrentQuestions();
    const updatedQuestions = questions.filter(q => q.id !== questionId);
    updateCurrentQuestions(updatedQuestions);

    await deleteQuestion(selectedCategoryId, questionId);
    setSaveStatus('Spørgsmål slettet!');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  const exportConfiguration = () => {
    const dataStr = JSON.stringify(Object.fromEntries(questionsMap), null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'questions-config-all-categories.json';
    link.click();
  };

  const exportAsTypeScript = () => {
    if (!selectedCategoryId) return;

    const questions = getCurrentQuestions();
    const category = categories.find(c => c.categoryId === selectedCategoryId);

    let tsContent = `export interface Question {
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

export interface QuestionOption {
  label: string;
  value: string;
  tags: string[];
}

// Category: ${category?.name || 'Unknown'}
export const questions: Question[] = ${JSON.stringify(questions, null, 2)};
`;

    const dataBlob = new Blob([tsContent], { type: 'text/typescript' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `questions-${category?.name.toLowerCase().replace(/\s+/g, '-')}.ts`;
    link.click();

    alert('TypeScript fil downloadet! Kopier indholdet til src/data/questions.ts for at opdatere koden.');
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Admin Adgang
          </h1>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Adgangskode
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Indtast kode"
              />
            </div>
            <button
              onClick={handleLogin}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Log ind
            </button>
            <button
              onClick={onBack}
              className="w-full text-gray-600 hover:text-gray-900 transition-colors"
            >
              Tilbage
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {modalState.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {modalState.type === 'addTag' && 'Vælg Power.dk filter som tag'}
                {modalState.type === 'editOption' && 'Rediger svarmulighed'}
                {modalState.type === 'addOption' && 'Tilføj ny svarmulighed'}
              </h3>
              <button
                onClick={() => setModalState({ ...modalState, isOpen: false })}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {modalState.type === 'addOption' ? (
              <>
                <input
                  type="text"
                  value={modalState.inputValue}
                  onChange={(e) => setModalState({ ...modalState, inputValue: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-3"
                  placeholder="Indtast label (f.eks. 'Ja, meget vigtigt')"
                  autoFocus
                />
                <input
                  type="text"
                  value={modalState.inputValue2 || ''}
                  onChange={(e) => setModalState({ ...modalState, inputValue2: e.target.value })}
                  onKeyPress={(e) => e.key === 'Enter' && handleModalSubmit()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
                  placeholder="Indtast value (f.eks. 'very_important')"
                />
              </>
            ) : modalState.type === 'addTag' ? (
              <>
                <p className="text-sm text-gray-600 mb-3">
                  Vælg et filter fra Power.dk som skal tilføjes som tag. Dette sikrer at tags matcher API'ets filtre.
                </p>
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vælg filter
                  </label>
                  <select
                    value={modalState.inputValue}
                    onChange={(e) => setModalState({ ...modalState, inputValue: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  >
                    <option value="">-- Vælg et filter --</option>
                    {modalState.availableFilters?.map((filter) => (
                      <option key={filter.apiKey} value={filter.apiKey}>
                        {filter.name}
                      </option>
                    ))}
                  </select>
                </div>
                {modalState.inputValue && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-xs font-medium text-blue-900 mb-2">
                      Vælg værdi(er) for {modalState.availableFilters?.find(f => f.apiKey === modalState.inputValue)?.name}:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {modalState.availableFilters
                        ?.find(f => f.apiKey === modalState.inputValue)
                        ?.values.map((val) => {
                          const isSelected = modalState.selectedFilterValues?.includes(val);
                          return (
                            <button
                              key={val}
                              onClick={() => {
                                const current = modalState.selectedFilterValues || [];
                                const newValues = isSelected
                                  ? current.filter(v => v !== val)
                                  : [...current, val];
                                setModalState({ ...modalState, selectedFilterValues: newValues });
                              }}
                              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                isSelected
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <input
                type="text"
                value={modalState.inputValue}
                onChange={(e) => setModalState({ ...modalState, inputValue: e.target.value })}
                onKeyPress={(e) => e.key === 'Enter' && handleModalSubmit()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
                placeholder="Indtast tekst"
                autoFocus
              />
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setModalState({ ...modalState, isOpen: false })}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Annuller
              </button>
              <button
                onClick={handleModalSubmit}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Gem
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ChevronLeft className="w-5 h-5 mr-1" />
          Tilbage til forside
        </button>
        <div className="flex gap-2 items-center">
          {saveStatus && (
            <span className={`text-sm ${saveStatus.includes('Fejl') ? 'text-red-600' : 'text-green-600'}`}>
              {saveStatus}
            </span>
          )}
          <button
            onClick={exportAsTypeScript}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
          >
            <Save className="w-4 h-4 mr-2" />
            Eksporter til TypeScript
          </button>
          <button
            onClick={exportConfiguration}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
          >
            <Save className="w-4 h-4 mr-2" />
            Eksporter JSON
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Admin Panel
        </h1>
        <p className="text-gray-600 mb-8">
          Rediger spørgsmål og tag-mapping for hver kategori
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Vælg Kategori
          </label>
          <select
            value={selectedCategoryId || ''}
            onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {categories.map((cat) => (
              <option key={cat.categoryId} value={cat.categoryId}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {selectedCategoryId && (
          <>
            <div className="mb-4">
              <button
                onClick={handleAddQuestion}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tilføj nyt spørgsmål
              </button>
            </div>
            <div className="space-y-8">
              {getCurrentQuestions().map((question) => (
                <QuestionEditor
                  key={question.id}
                  question={question}
                  isEditing={editingId === question.id}
                  onEdit={() => setEditingId(editingId === question.id ? null : question.id)}
                  onSave={(newText) => handleSaveQuestion(question.id, newText)}
                  onDelete={() => handleDeleteQuestion(question.id)}
                  onEditOption={(optionValue, currentLabel) => handleEditOption(question.id, optionValue, currentLabel)}
                  onAddOption={() => handleAddOption(question.id)}
                  onAddTag={(optionValue) => handleAddTag(question.id, optionValue)}
                  onRemoveTag={(optionValue, tag) => handleRemoveTag(question.id, optionValue, tag)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface QuestionEditorProps {
  question: Question;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (newText: string) => void;
  onDelete: () => void;
  onEditOption: (optionValue: string, currentLabel: string) => void;
  onAddOption: () => void;
  onAddTag: (optionValue: string) => void;
  onRemoveTag: (optionValue: string, tagIndex: number) => void;
}

const QuestionEditor = ({
  question,
  isEditing,
  onEdit,
  onSave,
  onDelete,
  onEditOption,
  onAddOption,
  onAddTag,
  onRemoveTag
}: QuestionEditorProps) => {
  const [editText, setEditText] = useState(question.text);

  return (
    <div className="border-2 border-gray-200 rounded-lg p-6">
      <div className="flex items-start justify-between mb-4">
        {isEditing ? (
          <div className="flex-1 mr-4">
            <input
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        ) : (
          <h3 className="text-lg font-semibold text-gray-900 flex-1">
            {question.text}
          </h3>
        )}
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button
                onClick={() => onSave(editText)}
                className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                title="Gem ændringer"
              >
                <Save className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setEditText(question.text);
                  onEdit();
                }}
                className="p-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                title="Annuller"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onEdit}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                title="Rediger spørgsmål"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={onDelete}
                className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                title="Slet spørgsmål"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Svarmuligheder:</span>
          <button
            onClick={onAddOption}
            className="text-sm px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
          >
            <Plus className="w-3 h-3 mr-1" />
            Tilføj svarmulighed
          </button>
        </div>
        {question.options?.map((option) => (
          <div key={option.value} className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-gray-900">{option.label}</span>
              <button
                onClick={() => onEditOption(option.value, option.label)}
                className="text-blue-600 hover:text-blue-700 text-sm"
              >
                Rediger
              </button>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-sm text-gray-600">Tags:</span>
              {option.tags.map((tag, tagIndex) => {
                const displayText = typeof tag === 'string'
                  ? tag
                  : `${tag.filterKey}: ${tag.filterValue}`;
                const bgColor = typeof tag === 'string'
                  ? 'bg-gray-100 text-gray-700'
                  : 'bg-green-100 text-green-700';

                return (
                  <span
                    key={tagIndex}
                    className={`${bgColor} px-3 py-1 rounded-full text-sm flex items-center gap-2`}
                  >
                    {displayText}
                    <button
                      onClick={() => onRemoveTag(option.value, tagIndex)}
                      className="hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
              <button
                onClick={() => onAddTag(option.value)}
                className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm flex items-center gap-1 hover:bg-gray-300"
              >
                <Plus className="w-3 h-3" />
                Tilføj Power.dk filter
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
