import { supabase } from "./supabase"

export interface TreatmentCategory {
  id: string
  name: string
  description: string | null
  color: string
  icon: string | null
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  treatment_count?: number
  addon_count?: number
}

export interface CreateCategoryData {
  name: string
  description?: string
  color: string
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
  id: string
  name: string
  description: string | null
  color: string
  icon: string | null
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  treatment_count: number
  addon_count: number
}

// Default category colors
export const DEFAULT_CATEGORY_COLORS = [
  "#ef4444", // red-500
  "#f97316", // orange-500
  "#eab308", // yellow-500
  "#22c55e", // green-500
  "#06b6d4", // cyan-500
  "#3b82f6", // blue-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#f59e0b", // amber-500
  "#10b981", // emerald-500
  "#6366f1", // indigo-500
  "#84cc16", // lime-500
]

// Export alias for backward compatibility
export const CATEGORY_COLORS = DEFAULT_CATEGORY_COLORS

// Get all categories with optional usage statistics
export async function getCategories(includeUsage = false): Promise<TreatmentCategory[]> {
  try {
    console.log("getCategories called with includeUsage:", includeUsage)

    if (includeUsage) {
      // Try to use RPC function first
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc("get_categories_with_usage")

        if (!rpcError && rpcData) {
          console.log("Categories with usage fetched via RPC:", rpcData.length)
          return rpcData.map((cat: any) => ({
            ...cat,
            treatment_count: Number(cat.treatment_count) || 0,
            addon_count: Number(cat.addon_count) || 0,
          }))
        }
      } catch (rpcError) {
        console.warn("RPC function not available, falling back to manual queries")
      }

      // Fallback to manual queries
      const { data: categories, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true })

      if (categoriesError) {
        console.error("Error fetching categories:", categoriesError)
        throw categoriesError
      }

      // Get usage counts manually
      const categoriesWithUsage = await Promise.all(
        (categories || []).map(async (category) => {
          const [treatmentCount, addonCount] = await Promise.all([
            supabase
              .from("treatments")
              .select("id", { count: "exact" })
              .eq("treatment_categories", category.id)
              .eq("is_active", true),
            supabase
              .from("treatment_addons")
              .select("id", { count: "exact" })
              .eq("treatment_categories", category.id)
              .eq("is_active", true),
          ])

          return {
            ...category,
            treatment_count: treatmentCount.count || 0,
            addon_count: addonCount.count || 0,
          }
        }),
      )

      console.log("Categories with usage fetched manually:", categoriesWithUsage.length)
      return categoriesWithUsage
    } else {
      // Simple category fetch without usage
      const { data, error } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true })

      if (error) {
        console.error("Error fetching categories:", error)
        throw error
      }

      console.log("Categories fetched successfully:", data?.length || 0)
      return data || []
    }
  } catch (error) {
    console.error("Error in getCategories:", error)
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
    // Validate required fields
    if (!categoryData.name || categoryData.name.trim().length === 0) {
      throw new Error("Category name is required")
    }

    if (!categoryData.color || categoryData.color.trim().length === 0) {
      throw new Error("Category color is required")
    }

    // Get next display order if not provided
    let displayOrder = categoryData.display_order
    if (displayOrder === undefined) {
      const { data: maxOrderData } = await supabase
        .from("treatment_categories")
        .select("display_order")
        .order("display_order", { ascending: false })
        .limit(1)
        .single()

      displayOrder = (maxOrderData?.display_order || 0) + 1
    }

    const { data, error } = await supabase
      .from("treatment_categories")
      .insert({
        name: categoryData.name.trim(),
        description: categoryData.description?.trim() || null,
        color: categoryData.color.trim(),
        icon: categoryData.icon?.trim() || null,
        display_order: displayOrder,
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
    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Category name cannot be empty")
    }

    if (updates.color !== undefined && (!updates.color || updates.color.trim().length === 0)) {
      throw new Error("Category color cannot be empty")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.color !== undefined) updateData.color = updates.color.trim()
    if (updates.icon !== undefined) updateData.icon = updates.icon?.trim() || null
    if (updates.display_order !== undefined) updateData.display_order = updates.display_order
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("treatment_categories")
      .update(updateData)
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

// Delete category (soft delete)
export async function deleteCategory(id: string): Promise<void> {
  try {
    // Check if category is in use
    const [treatmentCount, addonCount] = await Promise.all([
      supabase.from("treatments").select("id", { count: "exact" }).eq("treatment_categories", id).eq("is_active", true),
      supabase
        .from("treatment_addons")
        .select("id", { count: "exact" })
        .eq("treatment_categories", id)
        .eq("is_active", true),
    ])

    const totalUsage = (treatmentCount.count || 0) + (addonCount.count || 0)
    if (totalUsage > 0) {
      throw new Error(`Cannot delete category: it is currently used by ${totalUsage} treatments/add-ons`)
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
export async function getCategoryUsage(categoryId: string): Promise<CategoryUsage | null> {
  try {
    const category = await getCategoryById(categoryId)
    if (!category) {
      return null
    }

    const [treatmentCount, addonCount] = await Promise.all([
      supabase
        .from("treatments")
        .select("id", { count: "exact" })
        .eq("treatment_categories", categoryId)
        .eq("is_active", true),
      supabase
        .from("treatment_addons")
        .select("id", { count: "exact" })
        .eq("treatment_categories", categoryId)
        .eq("is_active", true),
    ])

    return {
      ...category,
      treatment_count: treatmentCount.count || 0,
      addon_count: addonCount.count || 0,
    }
  } catch (error) {
    console.error("Error in getCategoryUsage:", error)
    throw error
  }
}

// Get random category color
export function getRandomCategoryColor(): string {
  const randomIndex = Math.floor(Math.random() * DEFAULT_CATEGORY_COLORS.length)
  return DEFAULT_CATEGORY_COLORS[randomIndex]
}

// Validate category data - MISSING EXPORT FIXED
export async function validateCategoryData(
  categoryData: Partial<CreateCategoryData>,
  excludeId?: string,
): Promise<string[]> {
  const errors: string[] = []

  // Check required fields
  if (!categoryData.name || categoryData.name.trim().length === 0) {
    errors.push("Category name is required")
  }

  // Check name length
  if (categoryData.name && categoryData.name.trim().length > 100) {
    errors.push("Category name must be 100 characters or less")
  }

  // Check description length
  if (categoryData.description && categoryData.description.trim().length > 500) {
    errors.push("Category description must be 500 characters or less")
  }

  // Check color format
  if (categoryData.color && !/^#[0-9A-Fa-f]{6}$/.test(categoryData.color)) {
    errors.push("Color must be a valid hex color (e.g., #FF6B6B)")
  }

  // Check for duplicate names
  if (categoryData.name) {
    let query = supabase
      .from("treatment_categories")
      .select("id")
      .eq("name", categoryData.name.trim())
      .eq("is_active", true)

    if (excludeId) {
      query = query.neq("id", excludeId)
    }

    const { data: existing } = await query.limit(1)
    if (existing && existing.length > 0) {
      errors.push("A category with this name already exists")
    }
  }

  return errors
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
        console.error("Error updating category order:", error)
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

// Get available colors for categories
export function getAvailableColors(): string[] {
  return DEFAULT_CATEGORY_COLORS
}

// Get available icons for categories
export function getAvailableIcons(): string[] {
  return ["✨", "💆", "⚡", "💉", "🧴", "🌿", "💎", "🔥", "❄️", "🌸"]
}

// Legacy compatibility functions
export async function getAllCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  try {
    const categories = await getCategories(false)
    return { success: true, categories }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch categories" }
  }
}

export async function getCategoriesWithUsage(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  try {
    const categories = await getCategories(true)
    return { success: true, categories }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch categories with usage" }
  }
}

export async function getCategoryUsageStats(categoryId: string): Promise<{
  success: boolean
  stats?: { treatment_count: number; addon_count: number; total_usage: number }
  error?: string
}> {
  try {
    const [treatmentCount, addonCount] = await Promise.all([
      supabase
        .from("treatments")
        .select("id", { count: "exact" })
        .eq("treatment_categories", categoryId)
        .eq("is_active", true),
      supabase
        .from("treatment_addons")
        .select("id", { count: "exact" })
        .eq("treatment_categories", categoryId)
        .eq("is_active", true),
    ])

    const stats = {
      treatment_count: treatmentCount.count || 0,
      addon_count: addonCount.count || 0,
      total_usage: (treatmentCount.count || 0) + (addonCount.count || 0),
    }

    return { success: true, stats }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch usage stats" }
  }
}

// Get all category usage statistics
export async function getAllCategoryUsageStats(): Promise<CategoryUsage[]> {
  try {
    const categories = await getCategories(false)
    const stats = await Promise.all(
      categories.map(async (category) => {
        const usage = await getCategoryUsage(category.id)
        return (
          usage || {
            ...category,
            treatment_count: 0,
            addon_count: 0,
          }
        )
      }),
    )
    return stats
  } catch (error) {
    console.error("Error in getAllCategoryUsageStats:", error)
    throw error
  }
}

// Legacy compatibility function
export async function getTreatmentCategories(): Promise<{
  success: boolean
  categories?: TreatmentCategory[]
  error?: string
}> {
  try {
    const categories = await getCategories(false)
    return { success: true, categories }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch categories" }
  }
}
