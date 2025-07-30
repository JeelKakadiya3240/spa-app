-- Add custom_price column to package_locations table
ALTER TABLE package_locations 
ADD COLUMN IF NOT EXISTS custom_price DECIMAL(10,2) DEFAULT NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_package_locations_custom_price 
ON package_locations(package_id, location_id, custom_price);

-- Add comment to document the column
COMMENT ON COLUMN package_locations.custom_price IS 'Custom price for this package at this specific location. NULL means use default package price.';

-- Update existing records to have NULL custom_price (which means use default)
UPDATE package_locations 
SET custom_price = NULL 
WHERE custom_price IS NOT DISTINCT FROM 0;
