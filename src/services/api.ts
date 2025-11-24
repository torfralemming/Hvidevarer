import axios from 'axios';
import { CategoryApiModel, ProductListWrapperWebApiModel, ProductWebApiModel } from '../types/api';
import { supabase, ProductDb } from './supabase';

const EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/power-api-proxy`;
export const CDN_HOST = 'https://media.power-cdn.net';

const apiClient = axios.create({
  baseURL: EDGE_FUNCTION_URL,
  timeout: 30000,
  headers: {
    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  }
});

export const fetchCategories = async (): Promise<CategoryApiModel[]> => {
  return [
    {
      categoryId: 1,
      name: 'Hvidevarer',
      shortName: 'Hvidevarer',
      logoUrl: '',
      sortValue: 1,
      childCategories: [
        {
          categoryId: 100,
          name: 'Vaskemaskiner',
          shortName: 'Vaskemaskiner',
          logoUrl: '',
          sortValue: 1,
          url: 'hvidevarer/vaskemaskiner'
        },
        {
          categoryId: 101,
          name: 'Tørretumblere',
          shortName: 'Tørretumblere',
          logoUrl: '',
          sortValue: 2,
          url: 'hvidevarer/toerretumblere'
        },
        {
          categoryId: 102,
          name: 'Opvaskemaskiner',
          shortName: 'Opvaskemaskiner',
          logoUrl: '',
          sortValue: 3,
          url: 'hvidevarer/opvaskemaskiner'
        },
        {
          categoryId: 103,
          name: 'Køleskabe',
          shortName: 'Køleskabe',
          logoUrl: '',
          sortValue: 4,
          url: 'hvidevarer/koeleskabe'
        }
      ]
    }
  ];
};

export const fetchProducts = async (
  categoryId: number,
  size: number = 50,
  from: number = 0
): Promise<ProductListWrapperWebApiModel> => {
  console.log('Fetching products from database for category:', categoryId);

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('category_id', categoryId)
      .range(from, from + size - 1);

    if (error) {
      console.error('Database error:', error);
      return {
        products: [],
        totalProductCount: 0,
        pageSize: size
      };
    }

    const products: ProductWebApiModel[] = (data || []).map((dbProduct: ProductDb) => ({
      productId: dbProduct.product_id,
      title: dbProduct.title,
      price: Number(dbProduct.price),
      previousPrice: dbProduct.previous_price ? Number(dbProduct.previous_price) : undefined,
      salesArguments: dbProduct.sales_arguments || '',
      productImage: dbProduct.image_path
        ? { basePath: dbProduct.image_path }
        : undefined,
      stockCount: dbProduct.stock_count || 0,
      energyClass: dbProduct.energy_class,
      specs: dbProduct.specifications
    }));

    console.log('Loaded', products.length, 'products from database');

    return {
      products,
      totalProductCount: products.length,
      pageSize: size
    };
  } catch (error) {
    console.error('Error fetching products from database:', error);
    return {
      products: [],
      totalProductCount: 0,
      pageSize: size
    };
  }
};
