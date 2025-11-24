import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found. Database features will be disabled.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

export interface CategoryDb {
  id: string;
  category_id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface QuestionDb {
  id: string;
  category_id: string;
  question_id: string;
  text: string;
  type: 'single' | 'multiple' | 'range';
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface QuestionOptionDb {
  id: string;
  question_id: string;
  label: string;
  value: string;
  tags: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface QuestionWithOptions extends QuestionDb {
  options: QuestionOptionDb[];
}

export interface ProductDb {
  id: string;
  product_id: number;
  category_id: number;
  title: string;
  price: number;
  previous_price?: number;
  sales_arguments?: string;
  image_path?: string;
  stock_count?: number;
  energy_class?: string;
  specifications?: any;
  created_at: string;
  updated_at: string;
}
