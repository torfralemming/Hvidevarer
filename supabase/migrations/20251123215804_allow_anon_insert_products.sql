/*
  # Allow public insert for products
  
  1. Changes
    - Drop existing restrictive insert policy
    - Add new policy allowing public inserts for import scripts
  
  2. Security
    - This is temporary for data import purposes
    - In production, this should be restricted to service role only
*/

DROP POLICY IF EXISTS "Authenticated users can insert products" ON products;

CREATE POLICY "Anyone can insert products"
  ON products
  FOR INSERT
  TO public
  WITH CHECK (true);
