import { supabase, CategoryDb, QuestionDb, QuestionOptionDb, QuestionWithOptions } from './supabase';
import { Question, QuestionOption, questions as defaultQuestions } from '../data/questions';
import { EnrichedProductModel } from '../types/api';

let useLocalFallback = false;

export const setUseLocalFallback = (shouldUse: boolean) => {
  useLocalFallback = shouldUse;
};

export const ensureCategoryExists = async (categoryId: number, categoryName: string): Promise<string | null> => {
  if (useLocalFallback) return null;

  try {
    const { data: existing, error: selectError } = await supabase
      .from('categories')
      .select('id')
      .eq('category_id', categoryId)
      .maybeSingle();

    if (selectError) throw selectError;

    if (existing) {
      return existing.id;
    }

    const { data: newCategory, error: insertError } = await supabase
      .from('categories')
      .insert({ category_id: categoryId, name: categoryName })
      .select('id')
      .single();

    if (insertError) throw insertError;

    return newCategory.id;
  } catch (error) {
    console.warn('Database error, falling back to local data:', error);
    setUseLocalFallback(true);
    return null;
  }
};

export const getQuestionsForCategory = async (categoryId: number): Promise<Question[]> => {
  if (useLocalFallback) {
    return defaultQuestions;
  }

  try {
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('category_id', categoryId)
      .maybeSingle();

    if (!category) {
      return defaultQuestions;
    }

    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select('*')
      .eq('category_id', category.id)
      .order('sort_order');

    if (questionsError) throw questionsError;

    if (!questions || questions.length === 0) {
      return defaultQuestions;
    }

    const questionsWithOptions: Question[] = await Promise.all(
      questions.map(async (q: QuestionDb) => {
        const { data: options } = await supabase
          .from('question_options')
          .select('*')
          .eq('question_id', q.id)
          .order('sort_order');

        return {
          id: q.question_id,
          text: q.text,
          type: q.type,
          options: options?.map((opt: QuestionOptionDb) => ({
            label: opt.label,
            value: opt.value,
            tags: opt.tags
          })) || []
        };
      })
    );

    return questionsWithOptions;
  } catch (error) {
    console.warn('Database error, falling back to local data:', error);
    setUseLocalFallback(true);
    return defaultQuestions;
  }
};

export const getAllCategoriesWithQuestions = async (): Promise<Map<number, Question[]>> => {
  if (useLocalFallback) {
    return new Map([[0, defaultQuestions]]);
  }

  try {
    const { data: categories, error: catError } = await supabase
      .from('categories')
      .select('*')
      .order('name');

    if (catError) throw catError;

    if (!categories || categories.length === 0) {
      return new Map([[0, defaultQuestions]]);
    }

    const result = new Map<number, Question[]>();

    for (const category of categories) {
      const questions = await getQuestionsForCategory(category.category_id);
      result.set(category.category_id, questions);
    }

    return result;
  } catch (error) {
    console.warn('Database error, falling back to local data:', error);
    setUseLocalFallback(true);
    return new Map([[0, defaultQuestions]]);
  }
};

export const saveQuestion = async (
  categoryId: number,
  question: Question,
  sortOrder: number
): Promise<boolean> => {
  if (useLocalFallback) return false;

  try {
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('category_id', categoryId)
      .maybeSingle();

    if (!category) return false;

    const { data: existingQuestion } = await supabase
      .from('questions')
      .select('id')
      .eq('category_id', category.id)
      .eq('question_id', question.id)
      .maybeSingle();

    let questionDbId: string;

    if (existingQuestion) {
      const { error: updateError } = await supabase
        .from('questions')
        .update({
          text: question.text,
          type: question.type,
          sort_order: sortOrder,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingQuestion.id);

      if (updateError) throw updateError;
      questionDbId = existingQuestion.id;

      await supabase
        .from('question_options')
        .delete()
        .eq('question_id', questionDbId);
    } else {
      const { data: newQuestion, error: insertError } = await supabase
        .from('questions')
        .insert({
          category_id: category.id,
          question_id: question.id,
          text: question.text,
          type: question.type,
          sort_order: sortOrder
        })
        .select('id')
        .single();

      if (insertError) throw insertError;
      questionDbId = newQuestion.id;
    }

    if (question.options && question.options.length > 0) {
      const optionsToInsert = question.options.map((opt, idx) => ({
        question_id: questionDbId,
        label: opt.label,
        value: opt.value,
        tags: opt.tags,
        sort_order: idx
      }));

      const { error: optionsError } = await supabase
        .from('question_options')
        .insert(optionsToInsert);

      if (optionsError) throw optionsError;
    }

    return true;
  } catch (error) {
    console.error('Error saving question:', error);
    return false;
  }
};

export const deleteQuestion = async (categoryId: number, questionId: string): Promise<boolean> => {
  if (useLocalFallback) return false;

  try {
    const { data: category } = await supabase
      .from('categories')
      .select('id')
      .eq('category_id', categoryId)
      .maybeSingle();

    if (!category) return false;

    const { error } = await supabase
      .from('questions')
      .delete()
      .eq('category_id', category.id)
      .eq('question_id', questionId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting question:', error);
    return false;
  }
};

export const clearProductCache = async (categoryId: number): Promise<void> => {
  if (useLocalFallback) return;

  try {
    await supabase
      .from('enriched_products_cache')
      .delete()
      .eq('category_id', categoryId);
  } catch (error) {
    console.error('Error clearing product cache:', error);
  }
};

export const cacheEnrichedProducts = async (
  categoryId: number,
  products: EnrichedProductModel[]
): Promise<void> => {
  if (useLocalFallback) return;

  try {
    const productsToCache = products.map(p => ({
      product_id: p.productId,
      category_id: categoryId,
      product_data: p,
      title: p.title,
      price: p.price,
      match_score: p.matchScore || 0
    }));

    const { error } = await supabase
      .from('enriched_products_cache')
      .upsert(productsToCache, { onConflict: 'product_id' });

    if (error) throw error;
  } catch (error) {
    console.error('Error caching enriched products:', error);
  }
};

export const getCachedProducts = async (
  categoryId: number,
  limit: number = 10
): Promise<EnrichedProductModel[]> => {
  if (useLocalFallback) return [];

  try {
    const { data, error } = await supabase
      .from('enriched_products_cache')
      .select('product_data')
      .eq('category_id', categoryId)
      .order('match_score', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return data?.map(row => row.product_data as EnrichedProductModel) || [];
  } catch (error) {
    console.error('Error fetching cached products:', error);
    return [];
  }
};
