-- Add customizable homepage content JSON column (Hero, Shop the Complete Look, Boutique Showcase)
ALTER TABLE "store_settings"
ADD COLUMN IF NOT EXISTS "storefront_content_json" JSONB;
