/*
  # Update RLS Policies to Allow Public Access

  1. Security Changes
    - Drop existing authenticated-only policies for INSERT, UPDATE, DELETE
    - Create new public policies for INSERT, UPDATE, DELETE operations
    - Keep existing public read policies
  
  2. Notes
    - This enables the admin panel to work without Supabase authentication
    - Admin authentication is currently handled by password check in frontend
    - In production, consider implementing proper Supabase auth and row-level permissions
*/

-- Drop existing authenticated-only policies
DROP POLICY IF EXISTS "Authenticated users can insert categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users can update categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users can delete categories" ON categories;

DROP POLICY IF EXISTS "Authenticated users can insert questions" ON questions;
DROP POLICY IF EXISTS "Authenticated users can update questions" ON questions;
DROP POLICY IF EXISTS "Authenticated users can delete questions" ON questions;

DROP POLICY IF EXISTS "Authenticated users can insert question_options" ON question_options;
DROP POLICY IF EXISTS "Authenticated users can update question_options" ON question_options;
DROP POLICY IF EXISTS "Authenticated users can delete question_options" ON question_options;

-- Create new public policies for categories
CREATE POLICY "Public can insert categories"
  ON categories FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update categories"
  ON categories FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete categories"
  ON categories FOR DELETE
  USING (true);

-- Create new public policies for questions
CREATE POLICY "Public can insert questions"
  ON questions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update questions"
  ON questions FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete questions"
  ON questions FOR DELETE
  USING (true);

-- Create new public policies for question_options
CREATE POLICY "Public can insert question_options"
  ON question_options FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update question_options"
  ON question_options FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete question_options"
  ON question_options FOR DELETE
  USING (true);