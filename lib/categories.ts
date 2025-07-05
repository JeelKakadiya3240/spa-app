import { supabase } from "./supabase"

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  color: string
  icon?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CategoryUsage {
  treatmentCount: number
  addonCount: number
  totalUsage: number
}

export interface CreateCategoryData {
  name: string
  description?: string
  color: string
  icon?: string
  is_active: boolean
}

export interface UpdateCategoryData {
  name?: string
  description?: string
  color?: string
  icon?: string
  is_active?: boolean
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

// Get all categories
export async function getCategories(): Promise<TreatmentCategory[]> {
  try {
    const { data, error } = await supabase.from("treatment_categories").select("*").order("name")

    if (error) {
      console.error("Error fetching categories:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getCategories:", error)
    throw error
  }
}

// Get only active categories
export async function getActiveCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  try {
    const { data, error } = await supabase.from("treatment_categories").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching active categories:", error)
      return { success: false, error: error.message }
    }

    return { success: true, categories: data || [] }
  } catch (error) {
    console.error("Error in getActiveCategories:", error)
    return { success: false, error: "Failed to fetch categories" }
  }
}

// Create a new category
export async function createCategory(categoryData: CreateCategoryData): Promise<TreatmentCategory> {
  try {
    const { data, error } = await supabase.from("treatment_categories").insert([categoryData]).select().single()

    if (error) {
      console.error("Error creating category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in createCategory:", error)
    throw error
  }
}

// Update an existing category
export async function updateCategory(id: string, categoryData: UpdateCategoryData): Promise<TreatmentCategory> {
  try {
    const { data, error } = await supabase
      .from("treatment_categories")
      .update({ ...categoryData, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in updateCategory:", error)
    throw error
  }
}

// Delete a category
export async function deleteCategory(id: string): Promise<void> {
  try {
    const { error } = await supabase.from("treatment_categories").delete().eq("id", id)

    if (error) {
      console.error("Error deleting category:", error)
      throw new Error(error.message)
    }
  } catch (error) {
    console.error("Error in deleteCategory:", error)
    throw error
  }
}

// Get category usage statistics
export async function getCategoryUsage(categoryId: string): Promise<CategoryUsage> {
  try {
    // Count treatments using this category
    const { count: treatmentCount, error: treatmentError } = await supabase
      .from("treatments")
      .select("*", { count: "exact", head: true })
      .eq("treatment_categories", categoryId)

    if (treatmentError) {
      console.error("Error counting treatments:", treatmentError)
      throw new Error(treatmentError.message)
    }

    // Count add-ons using this category
    const { count: addonCount, error: addonError } = await supabase
      .from("treatment_addons")
      .select("*", { count: "exact", head: true })
      .eq("treatment_categories", categoryId)

    if (addonError) {
      console.error("Error counting add-ons:", addonError)
      throw new Error(addonError.message)
    }

    return {
      treatmentCount: treatmentCount || 0,
      addonCount: addonCount || 0,
      totalUsage: (treatmentCount || 0) + (addonCount || 0),
    }
  } catch (error) {
    console.error("Error in getCategoryUsage:", error)
    throw error
  }
}

// Validate category data
export async function validateCategoryData(categoryData: Partial<CreateCategoryData>): Promise<string[]> {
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

  // Check for duplicate names (if creating new category)
  if (categoryData.name) {
    try {
      const { data: existingCategories, error } = await supabase
        .from("treatment_categories")
        .select("id, name")
        .ilike("name", categoryData.name.trim())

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
    const { data: categories, error } = await supabase.from("treatment_categories").select("color")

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

// Get treatment categories for dropdown/select components
export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  return getActiveCategories()
}

// Get addon categories for dropdown/select components
export async function getAddonCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  return getActiveCategories()
}

// Export all categories (alias for getCategories)
export async function getAllCategories(): Promise<TreatmentCategory[]> {
  return getCategories()
}
