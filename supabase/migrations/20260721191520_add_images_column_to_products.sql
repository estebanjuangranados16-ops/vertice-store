-- Add images gallery column to products table
-- This column was missing from the initial deployment.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';
