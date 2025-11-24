import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Check, Loader2 } from 'lucide-react';
import { Question, FilterTag } from '../data/questions';
import { UserTag } from '../types/api';
import { getQuestionsForCategory, clearProductCache } from '../services/database';

interface NeedsWizardProps {
  categoryId: number;
  categoryName: string;
  onComplete: (tags: UserTag[]) => void;
  onBack: () => void;
}

export const NeedsWizard = ({ categoryId, categoryName, onComplete, onBack }: NeedsWizardProps) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    loadQuestions();
    clearProductCache(categoryId);
  }, [categoryId]);

  const loadQuestions = async () => {
    setLoading(true);
    const questionsData = await getQuestionsForCategory(categoryId);
    setQuestions(questionsData);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-gray-600 mb-4">
          Der er ingen spørgsmål konfigureret for denne kategori endnu.
        </p>
        <button
          onClick={onBack}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Tilbage til kategorier
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  const handleSingleChoice = (value: string) => {
    const newAnswers = new Map(answers);
    newAnswers.set(currentQuestion.id, value);
    setAnswers(newAnswers);
  };

  const handleMultipleChoice = (value: string) => {
    const newAnswers = new Map(answers);
    const currentValues = (newAnswers.get(currentQuestion.id) as string[]) || [];

    if (currentValues.includes(value)) {
      newAnswers.set(
        currentQuestion.id,
        currentValues.filter(v => v !== value)
      );
    } else {
      newAnswers.set(currentQuestion.id, [...currentValues, value]);
    }
    setAnswers(newAnswers);
  };

  const isAnswered = (): boolean => {
    const answer = answers.get(currentQuestion.id);
    if (currentQuestion.type === 'multiple') {
      return Array.isArray(answer) && answer.length > 0;
    }
    return answer !== undefined && answer !== null;
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      const tags = extractTags();
      onComplete(tags);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else {
      onBack();
    }
  };

  const extractTags = (): UserTag[] => {
    const tags: UserTag[] = [];
    const searchKeywords: string[] = [];

    answers.forEach((answer, questionId) => {
      const question = questions.find(q => q.id === questionId);
      if (!question) return;

      if (question.type === 'single') {
        const option = question.options?.find(opt => opt.value === answer);
        if (option) {
          option.tags.forEach(tag => {
            if (typeof tag === 'string') {
              tags.push({ key: tag, value: answer });
            } else {
              tags.push({ key: tag.filterKey, value: tag.filterValue });
            }
          });
          if (option.searchKeywords) {
            searchKeywords.push(...option.searchKeywords);
          }
        }
      } else if (question.type === 'multiple' && Array.isArray(answer)) {
        answer.forEach(value => {
          const option = question.options?.find(opt => opt.value === value);
          if (option) {
            option.tags.forEach(tag => {
              if (typeof tag === 'string') {
                tags.push({ key: tag, value });
              } else {
                tags.push({ key: tag.filterKey, value: tag.filterValue });
              }
            });
            if (option.searchKeywords) {
              searchKeywords.push(...option.searchKeywords);
            }
          }
        });
      }
    });

    if (searchKeywords.length > 0) {
      tags.push({ key: 'SearchKeywords', value: searchKeywords.join(' ') });
    }

    return tags;
  };

  const isSelected = (value: string): boolean => {
    const answer = answers.get(currentQuestion.id);
    if (currentQuestion.type === 'multiple') {
      return Array.isArray(answer) && answer.includes(value);
    }
    return answer === value;
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <button
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ChevronLeft className="w-5 h-5 mr-1" />
          Tilbage til kategorier
        </button>

        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Behovsanalyse: {categoryName}</span>
            <span>Spørgsmål {currentQuestionIndex + 1} af {questions.length}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-8 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">
          {currentQuestion.text}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options?.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                if (currentQuestion.type === 'single') {
                  handleSingleChoice(option.value);
                } else {
                  handleMultipleChoice(option.value);
                }
              }}
              className={`w-full p-4 rounded-lg border-2 text-left transition-all duration-200 flex items-center justify-between ${
                isSelected(option.value)
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
              }`}
            >
              <span className="font-medium text-gray-900">{option.label}</span>
              {isSelected(option.value) && (
                <Check className="w-5 h-5 text-blue-600" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-between">
        <button
          onClick={handlePrevious}
          className="flex items-center px-6 py-3 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 mr-2" />
          {currentQuestionIndex === 0 ? 'Tilbage' : 'Forrige'}
        </button>

        <button
          onClick={handleNext}
          disabled={!isAnswered()}
          className={`flex items-center px-6 py-3 rounded-lg transition-colors ${
            isAnswered()
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {currentQuestionIndex === questions.length - 1 ? 'Se resultater' : 'Næste'}
          <ChevronRight className="w-5 h-5 ml-2" />
        </button>
      </div>
    </div>
  );
};
