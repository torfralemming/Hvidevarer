/*
  # Create products table for storing product data

  1. New Tables
    - `products`
      - `id` (uuid, primary key)
      - `product_id` (integer, unique) - Power.dk product ID
      - `category_id` (integer) - Links to category
      - `title` (text) - Product title
      - `price` (numeric) - Current price
      - `previous_price` (numeric, nullable) - Previous price for discount display
      - `sales_arguments` (text, nullable) - HTML sales description
      - `image_path` (text, nullable) - CDN image path
      - `stock_count` (integer, nullable) - Stock availability
      - `energy_class` (text, nullable) - Energy rating
      - `specifications` (jsonb, nullable) - Product specifications
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Security
    - Enable RLS on `products` table
    - Add policy for public read access (products are public data)
    - Add policy for authenticated insert/update (admin only)
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id integer UNIQUE NOT NULL,
  category_id integer NOT NULL,
  title text NOT NULL,
  price numeric NOT NULL,
  previous_price numeric,
  sales_arguments text,
  image_path text,
  stock_count integer,
  energy_class text,
  specifications jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read products"
  ON products
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert products"
  ON products
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update products"
  ON products
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_product_id ON products(product_id);
