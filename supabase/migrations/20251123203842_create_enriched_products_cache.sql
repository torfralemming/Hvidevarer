/*
  # Create enriched products cache table

  1. New Tables
    - `enriched_products_cache`
      - `id` (uuid, primary key)
      - `product_id` (integer, unique) - Power.dk product ID
      - `category_id` (integer) - Category this product belongs to
      - `product_data` (jsonb) - Full enriched product data
      - `title` (text) - Product title for searching
      - `price` (numeric) - Product price
      - `match_score` (integer) - Current match score
      - `created_at` (timestamptz) - When cached
      - `updated_at` (timestamptz) - Last updated

  2. Indexes
    - Index on category_id for fast category filtering
    - Index on product_id for uniqueness
    - Index on match_score for sorting

  3. Security
    - Enable RLS on `enriched_products_cache` table
    - Add policy for public read access (this is cached public data from Power.dk)
*/

CREATE TABLE IF NOT EXISTS enriched_products_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id integer UNIQUE NOT NULL,
  category_id integer NOT NULL,
  product_data jsonb NOT NULL,
  title text NOT NULL,
  price numeric NOT NULL,
  match_score integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enriched_products_category ON enriched_products_cache(category_id);
CREATE INDEX IF NOT EXISTS idx_enriched_products_score ON enriched_products_cache(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_enriched_products_product_id ON enriched_products_cache(product_id);

ALTER TABLE enriched_products_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read enriched products cache"
  ON enriched_products_cache FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can insert enriched products cache"
  ON enriched_products_cache FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update enriched products cache"
  ON enriched_products_cache FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete enriched products cache"
  ON enriched_products_cache FOR DELETE
  TO public
  USING (true);