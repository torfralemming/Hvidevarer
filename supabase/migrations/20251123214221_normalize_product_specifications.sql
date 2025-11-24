/*
  # Normalize product specifications to separate columns
  
  1. Changes to `products` table
    - Add individual specification columns:
      - `capacity` (numeric) - Washing capacity in kg
      - `spin_speed` (integer) - Spin speed in rpm
      - `noise_level` (integer) - Noise level in dB
      - `has_aqua_stop` (boolean) - AquaStop feature
      - `has_child_lock` (boolean) - Child lock feature
      - `has_quick_wash` (boolean) - Quick wash feature
      - `has_delay_start` (boolean) - Delay start feature
      - `has_steam_function` (boolean) - Steam function
      - `has_auto_dose` (boolean) - Automatic dosing
      - `width` (integer) - Width in cm
      - `height` (integer) - Height in cm
      - `depth` (integer) - Depth in cm
      - `wash_programs` (integer) - Number of wash programs
    - Migrate data from `specifications` jsonb to new columns
    - Remove `specifications` jsonb column
*/

-- Add new specification columns
ALTER TABLE products ADD COLUMN IF NOT EXISTS capacity numeric;
ALTER TABLE products ADD COLUMN IF NOT EXISTS spin_speed integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS noise_level integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_aqua_stop boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_child_lock boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_quick_wash boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_delay_start boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_steam_function boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_auto_dose boolean DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS width integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS height integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS depth integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS wash_programs integer;

-- Migrate data from jsonb to columns
UPDATE products SET
  capacity = (specifications->>'capacity')::numeric,
  spin_speed = (specifications->>'spinSpeed')::integer,
  noise_level = (specifications->>'noiseLevel')::integer,
  has_aqua_stop = (specifications->>'hasAquaStop')::boolean,
  has_child_lock = (specifications->>'hasChildLock')::boolean,
  has_quick_wash = (specifications->>'hasQuickWash')::boolean,
  has_delay_start = (specifications->>'hasDelayStart')::boolean,
  has_steam_function = (specifications->>'hasSteamFunction')::boolean,
  has_auto_dose = (specifications->>'hasAutoDose')::boolean,
  width = (specifications->>'width')::integer,
  height = (specifications->>'height')::integer,
  depth = (specifications->>'depth')::integer,
  wash_programs = (specifications->>'washPrograms')::integer
WHERE specifications IS NOT NULL;

-- Drop the old jsonb column
ALTER TABLE products DROP COLUMN IF EXISTS specifications;

-- Create indexes for filtering
CREATE INDEX IF NOT EXISTS idx_products_capacity ON products(capacity);
CREATE INDEX IF NOT EXISTS idx_products_spin_speed ON products(spin_speed);
CREATE INDEX IF NOT EXISTS idx_products_noise_level ON products(noise_level);
