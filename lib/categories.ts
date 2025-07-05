"use server"

import { createClient, createServerClient } from "./supabase"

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

export interface CategoryStats {
  id: string
  name: string
  color: string
  treatmentCount: number
  addonCount: number
  totalUsage: number
}

// Predefined color palette for categories
export const CATEGORY_COLORS = [
  "#ef4444", // red-500
  "#f97316", // orange-500
  "#eab308", // yellow-500
  "#22c55e", // green-500
  "#06b6d4", // cyan-500
  "#3b82f6", // blue-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
  "#64748b", // slate-500
  "#78716c", // stone-500
]

// Get all categories
export async function getCategories(): Promise<TreatmentCategory[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("treatment_categories").select("*").order("name")

  if (error) {
    console.error("Error fetching categories:", error)
    throw error
  }

  return data || []
}

// Get active categories only
export async function getActiveCategories(): Promise<TreatmentCategory[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("treatment_categories").select("*").eq("is_active", true).order("name")

  if (error) {
    console.error("Error fetching active categories:", error)
    throw error
  }

  return data || []
}

// Get category by ID
export async function getCategoryById(categoryId: string): Promise<TreatmentCategory | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("treatment_categories").select("*").eq("id", categoryId).single()

  if (error) {
    if (error.code === "PGRST116") {
      return null // Not found
    }
    console.error("Error fetching category:", error)
    throw error
  }

  return data
}

// Create new category
export async function createCategory(
  categoryData: Omit<TreatmentCategory, "id" | "created_at" | "updated_at">,
): Promise<TreatmentCategory> {
  const supabase = createServerClient()
  const { data, error } = await supabase.from("treatment_categories").insert([categoryData]).select().single()

  if (error) {
    console.error("Error creating category:", error)
    throw error
  }

  return data
}

// Update category
export async function updateCategory(
  categoryId: string,
  categoryData: Partial<Omit<TreatmentCategory, "id" | "created_at" | "updated_at">>,
): Promise<TreatmentCategory> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("treatment_categories")
    .update({ ...categoryData, updated_at: new Date().toISOString() })
    .eq("id", categoryId)
    .select()
    .single()

  if (error) {
    console.error("Error updating category:", error)
    throw error
  }

  return data
}

// Delete category (soft delete)
export async function deleteCategory(categoryId: string): Promise<void> {
  // First check if category is in use
  const isInUse = await isCategoryInUse(categoryId)
  if (isInUse) {
    throw new Error("Cannot delete category that is currently in use by treatments or addons")
  }

  const supabase = createServerClient()
  const { error } = await supabase
    .from("treatment_categories")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("id", categoryId)

  if (error) {
    console.error("Error deleting category:", error)
    throw error
  }
}

// Hard delete category (only if not in use)
export async function hardDeleteCategory(categoryId: string): Promise<void> {
  // First check if category is in use
  const isInUse = await isCategoryInUse(categoryId)
  if (isInUse) {
    throw new Error("Cannot delete category that is currently in use by treatments or addons")
  }

  const supabase = createServerClient()
  const { error } = await supabase.from("treatment_categories").delete().eq("id", categoryId)

  if (error) {
    console.error("Error hard deleting category:", error)
    throw error
  }
}

// Check if category is in use
export async function isCategoryInUse(categoryId: string): Promise<boolean> {
  const supabase = createClient()
  const [treatmentsResult, addonsResult] = await Promise.all([
    supabase.from("treatments").select("id", { count: "exact" }).eq("treatment_categories", categoryId),
    supabase.from("treatment_addons").select("id", { count: "exact" }).eq("treatment_categories", categoryId),
  ])

  const treatmentCount = treatmentsResult.count || 0
  const addonCount = addonsResult.count || 0

  return treatmentCount > 0 || addonCount > 0
}

// Get category usage statistics
export async function getCategoryStats(): Promise<CategoryStats[]> {
  const categories = await getCategories()

  const statsPromises = categories.map(async (category) => {
    const supabase = createClient()
    const [treatmentsResult, addonsResult] = await Promise.all([
      supabase.from("treatments").select("id", { count: "exact" }).eq("treatment_categories", category.id),
      supabase.from("treatment_addons").select("id", { count: "exact" }).eq("treatment_categories", category.id),
    ])

    const treatmentCount = treatmentsResult.count || 0
    const addonCount = addonsResult.count || 0

    return {
      id: category.id,
      name: category.name,
      color: category.color,
      treatmentCount,
      addonCount,
      totalUsage: treatmentCount + addonCount,
    }
  })

  const stats = await Promise.all(statsPromises)
  return stats.sort((a, b) => b.totalUsage - a.totalUsage)
}

// Get category usage for a specific category
export async function getCategoryUsage(categoryId: string): Promise<{
  treatmentCount: number
  addonCount: number
  totalUsage: number
  treatments: Array<{ id: string; name: string }>
  addons: Array<{ id: string; name: string }>
}> {
  const supabase = createClient()
  const [treatmentsResult, addonsResult] = await Promise.all([
    supabase.from("treatments").select("id, name").eq("treatment_categories", categoryId),
    supabase.from("treatment_addons").select("id, name").eq("treatment_categories", categoryId),
  ])

  const treatments = treatmentsResult.data || []
  const addons = addonsResult.data || []

  return {
    treatmentCount: treatments.length,
    addonCount: addons.length,
    totalUsage: treatments.length + addons.length,
    treatments,
    addons,
  }
}

// Search categories
export async function searchCategories(query: string): Promise<TreatmentCategory[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("treatment_categories")
    .select("*")
    .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
    .eq("is_active", true)
    .order("name")

  if (error) {
    console.error("Error searching categories:", error)
    throw error
  }

  return data || []
}

// Get random color for new category
export async function getRandomCategoryColor(): Promise<string> {
  return CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]
}

// Validate category data
export async function validateCategoryData(data: Partial<TreatmentCategory>): Promise<string[]> {
  const errors: string[] = []

  if (!data.name || data.name.trim().length === 0) {
    errors.push("Category name is required")
  }

  if (data.name && data.name.trim().length > 100) {
    errors.push("Category name must be less than 100 characters")
  }

  if (data.description && data.description.length > 500) {
    errors.push("Category description must be less than 500 characters")
  }

  if (!data.color || !data.color.match(/^#[0-9A-F]{6}$/i)) {
    errors.push("Valid color is required (hex format)")
  }

  return errors
}

// Bulk update categories
export async function bulkUpdateCategories(
  updates: Array<{ id: string; data: Partial<TreatmentCategory> }>,
): Promise<TreatmentCategory[]> {
  const results: TreatmentCategory[] = []

  for (const update of updates) {
    try {
      const result = await updateCategory(update.id, update.data)
      results.push(result)
    } catch (error) {
      console.error(`Error updating category ${update.id}:`, error)
      throw error
    }
  }

  return results
}

// Get categories with usage counts
export async function getCategoriesWithUsage(): Promise<Array<TreatmentCategory & { usage: number }>> {
  const categories = await getCategories()

  const categoriesWithUsage = await Promise.all(
    categories.map(async (category) => {
      const usage = await getCategoryUsage(category.id)
      return {
        ...category,
        usage: usage.totalUsage,
      }
    }),
  )

  return categoriesWithUsage.sort((a, b) => b.usage - a.usage)
}

// Get categories with stats (for the management interface)
export async function getCategoriesWithStats(): Promise<
  Array<TreatmentCategory & { treatment_count: number; addon_count: number; total_usage: number }>
> {
  const categories = await getCategories()

  const categoriesWithStats = await Promise.all(
    categories.map(async (category) => {
      const usage = await getCategoryUsage(category.id)
      return {
        ...category,
        treatment_count: usage.treatmentCount,
        addon_count: usage.addonCount,
        total_usage: usage.totalUsage,
      }
    }),
  )

  return categoriesWithStats.sort((a, b) => b.total_usage - a.total_usage)
}
