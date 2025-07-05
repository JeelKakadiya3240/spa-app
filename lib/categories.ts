import { supabase } from "./supabase"

export interface TreatmentCategory {
  id: string
  name: string
  description: string | null
  color: string
  icon: string | null
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface CreateCategoryData {
  name: string
  description?: string
  color?: string
  icon?: string
  display_order?: number
}

export interface UpdateCategoryData {
  name?: string
  description?: string
  color?: string
  icon?: string
  display_order?: number
  is_active?: boolean
}

export interface CategoryUsage {
  treatmentCount: number
  addonCount: number
  totalUsage: number
}

// Predefined color palette for categories
export const CATEGORY_COLORS = [
  "#3B82F6", // Blue
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#8B5CF6", // Violet
  "#06B6D4", // Cyan
  "#84CC16", // Lime
  "#F97316", // Orange
  "#EC4899", // Pink
  "#6366F1", // Indigo
  "#14B8A6", // Teal
  "#A855F7", // Purple
  "#22C55E", // Green
  "#F43F5E", // Rose
  "#6B7280", // Gray
  "#DC2626", // Red-600
  "#7C3AED", // Violet-600
  "#059669", // Emerald-600
  "#D97706", // Amber-600
  "#4F46E5", // Indigo-600
]

// Predefined icons for categories
export const CATEGORY_ICONS = [
  "✨", // Sparkles
  "❤️", // Heart
  "👤", // User
  "😊", // Smile
  "⭐", // Star
  "⚡", // Zap
  "☀️", // Sun
  "🌙", // Moon
  "🌸", // Flower
  "🍃", // Leaf
  "💧", // Droplets
  "🔥", // Flame
  "💨", // Wind
  "⛰️", // Mountain
  "🌊", // Waves
]

// Get all active categories
export async function getActiveCategories(): Promise<TreatmentCategory[]> {
  try {
    console.log("🔍 Fetching active categories...")

    const { data, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching active categories:", error)
      throw new Error(`Failed to fetch categories: ${error.message}`)
    }

    console.log("✅ Active categories loaded:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("❌ Error in getActiveCategories:", error)
    throw error
  }
}

// Get all categories (including inactive)
export async function getAllCategories(): Promise<TreatmentCategory[]> {
  try {
    console.log("🔍 Fetching all categories...")

    const { data, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching all categories:", error)
      throw new Error(`Failed to fetch categories: ${error.message}`)
    }

    console.log("✅ All categories loaded:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("❌ Error in getAllCategories:", error)
    throw error
  }
}

// Get categories (with optional active filter)
export async function getCategories(activeOnly = true): Promise<TreatmentCategory[]> {
  try {
    console.log(`🔍 Fetching categories (activeOnly: ${activeOnly})...`)

    let query = supabase.from("treatment_categories").select("*")

    if (activeOnly) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query.order("display_order", { ascending: true }).order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching categories:", error)
      throw new Error(`Failed to fetch categories: ${error.message}`)
    }

    console.log("✅ Categories loaded:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("❌ Error in getCategories:", error)
    throw error
  }
}

// Get category by ID
export async function getCategoryById(id: string): Promise<TreatmentCategory | null> {
  try {
    const { data, error } = await supabase.from("treatment_categories").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching category:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in getCategoryById:", error)
    throw error
  }
}

// Create new category
export async function createCategory(categoryData: CreateCategoryData): Promise<TreatmentCategory> {
  try {
    // Check if category name already exists
    const { data: existing } = await supabase
      .from("treatment_categories")
      .select("id")
      .eq("name", categoryData.name)
      .eq("is_active", true)
      .single()

    if (existing) {
      throw new Error("A category with this name already exists")
    }

    // Get the next display order
    const { data: maxOrderData } = await supabase
      .from("treatment_categories")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)

    const nextOrder = (maxOrderData?.[0]?.display_order || 0) + 1

    const { data, error } = await supabase
      .from("treatment_categories")
      .insert({
        name: categoryData.name,
        description: categoryData.description || null,
        color: categoryData.color || "#3B82F6",
        icon: categoryData.icon || "✨",
        display_order: categoryData.display_order || nextOrder,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating category:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in createCategory:", error)
    throw error
  }
}

// Update category
export async function updateCategory(id: string, updates: UpdateCategoryData): Promise<TreatmentCategory> {
  try {
    // If updating name, check for duplicates
    if (updates.name) {
      const { data: existing } = await supabase
        .from("treatment_categories")
        .select("id")
        .eq("name", updates.name)
        .eq("is_active", true)
        .neq("id", id)
        .single()

      if (existing) {
        throw new Error("A category with this name already exists")
      }
    }

    const { data, error } = await supabase
      .from("treatment_categories")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating category:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in updateCategory:", error)
    throw error
  }
}

// Delete category (soft delete by setting is_active to false)
export async function deleteCategory(id: string): Promise<void> {
  try {
    // Check if category is in use
    const usage = await getCategoryUsage(id)
    if (usage.totalUsage > 0) {
      throw new Error(
        `Cannot delete category. It is currently used by ${usage.treatmentCount} treatments and ${usage.addonCount} add-ons.`,
      )
    }

    const { error } = await supabase
      .from("treatment_categories")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting category:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in deleteCategory:", error)
    throw error
  }
}

// Get category usage statistics
export async function getCategoryUsage(id: string): Promise<CategoryUsage> {
  try {
    // Count treatments using this category
    const { data: treatments } = await supabase
      .from("treatments")
      .select("id")
      .eq("treatment_categories", id)
      .eq("is_active", true)

    // Count add-ons using this category
    const { data: addons } = await supabase
      .from("treatment_addons")
      .select("id")
      .eq("treatment_categories", id)
      .eq("is_active", true)

    return {
      treatmentCount: treatments?.length || 0,
      addonCount: addons?.length || 0,
      totalUsage: (treatments?.length || 0) + (addons?.length || 0),
    }
  } catch (error) {
    console.error("Error in getCategoryUsage:", error)
    return {
      treatmentCount: 0,
      addonCount: 0,
      totalUsage: 0,
    }
  }
}

// Validate category data
export async function validateCategoryData(
  categoryData: Partial<CreateCategoryData>,
  excludeId?: string,
): Promise<string[]> {
  const errors: string[] = []

  // Check required fields
  if (!categoryData.name || categoryData.name.trim().length === 0) {
    errors.push("Category name is required")
  }

  if (!categoryData.color || categoryData.color.trim().length === 0) {
    errors.push("Category color is required")
  }

  // Check name length
  if (categoryData.name && categoryData.name.trim().length > 100) {
    errors.push("Category name must be 100 characters or less")
  }

  // Check description length
  if (categoryData.description && categoryData.description.trim().length > 500) {
    errors.push("Category description must be 500 characters or less")
  }

  // Check color format (basic hex color validation)
  if (categoryData.color && !/^#[0-9A-F]{6}$/i.test(categoryData.color)) {
    errors.push("Category color must be a valid hex color (e.g., #FF0000)")
  }

  // Check for duplicate names (excluding current category if editing)
  if (categoryData.name) {
    try {
      let query = supabase
        .from("treatment_categories")
        .select("id, name")
        .ilike("name", categoryData.name.trim())
        .eq("is_active", true)

      if (excludeId) {
        query = query.neq("id", excludeId)
      }

      const { data: existingCategories, error } = await query

      if (error) {
        console.error("Error checking for duplicate category names:", error)
        errors.push("Unable to validate category name uniqueness")
      } else if (existingCategories && existingCategories.length > 0) {
        errors.push("A category with this name already exists")
      }
    } catch (error) {
      console.error("Error in name validation:", error)
      errors.push("Unable to validate category name")
    }
  }

  return errors
}

// Get a random color from the predefined palette
export async function getRandomCategoryColor(): Promise<string> {
  try {
    // Get currently used colors
    const { data: categories, error } = await supabase
      .from("treatment_categories")
      .select("color")
      .eq("is_active", true)

    if (error) {
      console.error("Error fetching category colors:", error)
      // Return a random color from the palette if we can't fetch existing ones
      return CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]
    }

    const usedColors = categories?.map((cat) => cat.color) || []
    const availableColors = CATEGORY_COLORS.filter((color) => !usedColors.includes(color))

    // If all colors are used, return a random one from the full palette
    if (availableColors.length === 0) {
      return CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]
    }

    // Return a random available color
    return availableColors[Math.floor(Math.random() * availableColors.length)]
  } catch (error) {
    console.error("Error in getRandomCategoryColor:", error)
    return CATEGORY_COLORS[0] // Return the first color as fallback
  }
}

// Get a random icon from the predefined list
export function getRandomCategoryIcon(): string {
  return CATEGORY_ICONS[Math.floor(Math.random() * CATEGORY_ICONS.length)]
}

// Reorder categories
export async function reorderCategories(categoryIds: string[]): Promise<void> {
  try {
    const updates = categoryIds.map((id, index) => ({
      id,
      display_order: index + 1,
      updated_at: new Date().toISOString(),
    }))

    for (const update of updates) {
      const { error } = await supabase
        .from("treatment_categories")
        .update({
          display_order: update.display_order,
          updated_at: update.updated_at,
        })
        .eq("id", update.id)

      if (error) {
        console.error("Error reordering category:", error)
        throw error
      }
    }
  } catch (error) {
    console.error("Error in reorderCategories:", error)
    throw error
  }
}

// Search categories
export async function searchCategories(query: string): Promise<TreatmentCategory[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("Error searching categories:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in searchCategories:", error)
    throw error
  }
}

// Get categories with usage statistics
export async function getCategoriesWithUsage(): Promise<
  (TreatmentCategory & {
    treatmentCount: number
    addonCount: number
    totalUsage: number
  })[]
> {
  try {
    const categories = await getAllCategories()
    const categoriesWithUsage = await Promise.all(
      categories.map(async (category) => {
        const usage = await getCategoryUsage(category.id)
        return {
          ...category,
          ...usage,
        }
      }),
    )

    return categoriesWithUsage
  } catch (error) {
    console.error("Error in getCategoriesWithUsage:", error)
    throw error
  }
}

// Bulk update categories
export async function bulkUpdateCategories(
  updates: Array<{ id: string; updates: UpdateCategoryData }>,
): Promise<TreatmentCategory[]> {
  try {
    const results = await Promise.all(updates.map(({ id, updates }) => updateCategory(id, updates)))
    return results
  } catch (error) {
    console.error("Error in bulkUpdateCategories:", error)
    throw error
  }
}

// Import categories from CSV or JSON
export async function importCategories(categories: Array<Omit<CreateCategoryData, "display_order">>): Promise<{
  success: TreatmentCategory[]
  errors: Array<{ category: any; error: string }>
}> {
  const success: TreatmentCategory[] = []
  const errors: Array<{ category: any; error: string }> = []

  for (const categoryData of categories) {
    try {
      const validationErrors = await validateCategoryData(categoryData)
      if (validationErrors.length > 0) {
        errors.push({
          category: categoryData,
          error: validationErrors.join(", "),
        })
        continue
      }

      const newCategory = await createCategory(categoryData)
      success.push(newCategory)
    } catch (error) {
      errors.push({
        category: categoryData,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }
  }

  return { success, errors }
}

// Get next available color
export async function getNextAvailableColor(): Promise<string> {
  try {
    const categories = await getCategories(true)
    const usedColors = categories.map((cat) => cat.color)

    for (const color of CATEGORY_COLORS) {
      if (!usedColors.includes(color)) {
        return color
      }
    }

    // If all default colors are used, return a random one
    return CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]
  } catch (error) {
    console.error("Error getting next available color:", error)
    return CATEGORY_COLORS[0]
  }
}

// Get next available icon
export async function getNextAvailableIcon(): Promise<string> {
  try {
    const categories = await getCategories(true)
    const usedIcons = categories.map((cat) => cat.icon).filter(Boolean)

    for (const icon of CATEGORY_ICONS) {
      if (!usedIcons.includes(icon)) {
        return icon
      }
    }

    // If all default icons are used, return a random one
    return CATEGORY_ICONS[Math.floor(Math.random() * CATEGORY_ICONS.length)]
  } catch (error) {
    console.error("Error getting next available icon:", error)
    return CATEGORY_ICONS[0]
  }
}
