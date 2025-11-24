import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const envPath = resolve(__dirname, '../.env');
const envContent = readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

const supabaseUrl = envVars.VITE_SUPABASE_URL;
const supabaseKey = envVars.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = envVars.SUPABASE_SERVICE_ROLE_KEY || supabaseKey;
const supabase = createClient(supabaseUrl, serviceRoleKey);

const EDGE_FUNCTION_URL = `${supabaseUrl}/functions/v1/power-api-proxy`;

interface ProductApiResponse {
  products: Array<{
    productId: number;
    title: string;
    price: number;
    previousPrice?: number;
    salesArguments?: string;
    productImage?: {
      basePath: string;
    };
    stockCount?: number;
    energyClass?: string;
    createdDate?: string;
    specs?: any;
  }>;
  totalProductCount: number;
}

async function fetchProductsFromApi(categoryId: number, size: number = 50, from: number = 0): Promise<ProductApiResponse> {
  const params = new URLSearchParams({
    endpoint: '/productlists',
    categoryId: categoryId.toString(),
    size: size.toString(),
    from: from.toString()
  });

  const response = await fetch(`${EDGE_FUNCTION_URL}?${params.toString()}`, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
    }
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return await response.json();
}

async function importProducts() {
  console.log('Starting product import for category 100...');

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 300);
  console.log('Importing products added after:', cutoffDate.toISOString());

  let from = 0;
  const size = 50;
  let totalImported = 0;
  let hasMore = true;

  while (hasMore) {
    console.log(`\nFetching products ${from} to ${from + size}...`);

    const apiResponse = await fetchProductsFromApi(100, size, from);

    if (!apiResponse.products || apiResponse.products.length === 0) {
      console.log('No more products to fetch');
      hasMore = false;
      break;
    }

    const recentProducts = apiResponse.products.filter(product => {
      if (!product.createdDate) return true;
      const productDate = new Date(product.createdDate);
      return productDate >= cutoffDate;
    });

    console.log(`Found ${recentProducts.length} products within the last 300 days out of ${apiResponse.products.length} fetched`);

    for (const product of recentProducts) {
      const { data: existing } = await supabase
        .from('products')
        .select('product_id')
        .eq('product_id', product.productId)
        .maybeSingle();

      if (existing) {
        console.log(`Product ${product.productId} already exists, skipping`);
        continue;
      }

      const { error } = await supabase
        .from('products')
        .insert({
          product_id: product.productId,
          category_id: 100,
          title: product.title,
          price: product.price,
          previous_price: product.previousPrice || null,
          sales_arguments: product.salesArguments || null,
          image_path: product.productImage?.basePath || null,
          stock_count: product.stockCount || 0,
          energy_class: product.energyClass || null,
          capacity: product.specs?.capacity || null,
          spin_speed: product.specs?.spinSpeed || null,
          noise_level: product.specs?.noiseLevel || null,
          has_aqua_stop: product.specs?.hasAquaStop || false,
          has_child_lock: product.specs?.hasChildLock || false,
          has_quick_wash: product.specs?.hasQuickWash || false,
          has_delay_start: product.specs?.hasDelayStart || false,
          has_steam_function: product.specs?.hasSteamFunction || false,
          has_auto_dose: product.specs?.hasAutoDose || false,
          width: product.specs?.width || null,
          height: product.specs?.height || null,
          depth: product.specs?.depth || null,
          wash_programs: product.specs?.washPrograms || null
        });

      if (error) {
        console.error(`Failed to insert product ${product.productId}:`, error);
      } else {
        console.log(`✓ Imported product ${product.productId}: ${product.title}`);
        totalImported++;
      }
    }

    if (apiResponse.products.length < size) {
      hasMore = false;
    } else {
      from += size;
    }
  }

  console.log(`\n✅ Import complete! Total products imported: ${totalImported}`);
}

importProducts().catch(console.error);
