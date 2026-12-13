-- SarvaCart Product Images Cloudinary Migration
-- Version: 0002_product_images_cloudinary
-- Description: Adds Cloudinary public_id and is_primary columns to product_images table.

-- Add public_id column for Cloudinary asset tracking and deletion
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS public_id TEXT;

-- Add is_primary column to mark the primary/thumbnail image
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT FALSE;

-- Index for product lookup
CREATE INDEX IF NOT EXISTS product_images_product_idx ON product_images(product_id);

-- Index for primary image lookup per product
CREATE INDEX IF NOT EXISTS product_images_primary_idx ON product_images(product_id, is_primary);
