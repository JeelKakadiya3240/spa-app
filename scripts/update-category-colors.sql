-- Update category colors with vibrant, distinct colors
-- This script assigns unique colors to existing categories

-- First, let's see what categories exist
DO $$
DECLARE
    category_record RECORD;
    color_index INTEGER := 0;
    colors TEXT[] := ARRAY[
        '#3B82F6', -- Blue
        '#10B981', -- Emerald
        '#F59E0B', -- Amber
        '#EF4444', -- Red
        '#8B5CF6', -- Violet
        '#06B6D4', -- Cyan
        '#84CC16', -- Lime
        '#F97316', -- Orange
        '#EC4899', -- Pink
        '#6366F1', -- Indigo
        '#14B8A6', -- Teal
        '#A855F7', -- Purple
        '#22C55E', -- Green
        '#F43F5E', -- Rose
        '#6B7280', -- Gray
        '#DC2626', -- Red-600
        '#7C3AED', -- Violet-600
        '#059669', -- Emerald-600
        '#D97706', -- Amber-600
        '#4F46E5'  -- Indigo-600
    ];
BEGIN
    -- Update existing categories with distinct colors
    FOR category_record IN 
        SELECT id, name 
        FROM treatment_categories 
        WHERE is_active = true 
        ORDER BY created_at ASC
    LOOP
        color_index := color_index + 1;
        
        -- Wrap around if we have more categories than colors
        IF color_index > array_length(colors, 1) THEN
            color_index := 1;
        END IF;
        
        UPDATE treatment_categories 
        SET 
            color = colors[color_index],
            updated_at = NOW()
        WHERE id = category_record.id;
        
        RAISE NOTICE 'Updated category "%" with color %', category_record.name, colors[color_index];
    END LOOP;
    
    RAISE NOTICE 'Updated % categories with distinct colors', color_index;
END $$;

-- Verify the updates
SELECT 
    name,
    color,
    is_active,
    display_order
FROM treatment_categories 
ORDER BY display_order, name;
