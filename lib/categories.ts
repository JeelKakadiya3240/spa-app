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
  is_active?: boolean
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

export interface CategoryDeletionImpact {
  canDelete: boolean
  category: TreatmentCategory
  affectedTreatments: Array<{
    id: string
    name: string
    description: string | null
    base_price: number
    is_active: boolean
  }>
  totalTreatments: number
  activeTreatments: number
  inactiveTreatments: number
  visitHistory: {
    totalVisits: number
    recentVisits: number // visits in last 30 days
  }
  recommendations: string[]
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

    // First, get all categories
    const { data: categories, error: categoriesError } = await supabase
      .from("treatment_categories")
      .select("*")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (categoriesError) {
      console.error("Error fetching categories:", categoriesError)
      throw categoriesError
    }

    console.log("Raw categories fetched:", categories?.length || 0)

    if (!categories || categories.length === 0) {
      console.log("No categories found in database")
      return []
    }

    if (includeUsage) {
      // Get usage counts for each category
      const categoriesWithUsage = await Promise.all(
        categories.map(async (category) => {
          try {
            // Count treatments using this category
            const { count: treatmentCount } = await supabase
              .from("treatments")
              .select("*", { count: "exact", head: true })
              .eq("treatment_categories", category.id)
              .eq("is_active", true)

            return {
              ...category,
              treatment_count: treatmentCount || 0,
              addon_count: 0, // Addons are not related to categories directly
            }
          } catch (error) {
            console.error(`Error getting usage for category ${category.id}:`, error)
            return {
              ...category,
              treatment_count: 0,
              addon_count: 0,
            }
          }
        }),
      )

      console.log("Categories with usage fetched:", categoriesWithUsage.length)
      return categoriesWithUsage
    } else {
      console.log("Categories fetched successfully:", categories.length)
      return categories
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
        is_active: categoryData.is_active !== undefined ? categoryData.is_active : true,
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

// Get detailed deletion impact analysis
export async function getCategoryDeletionImpact(categoryId: string): Promise<CategoryDeletionImpact> {
  try {
    console.log("Analyzing deletion impact for category:", categoryId)

    // Get the category
    const category = await getCategoryById(categoryId)
    if (!category) {
      throw new Error("Category not found")
    }

    // Get all treatments using this category
    const { data: treatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("id, name, description, base_price, is_active")
      .eq("treatment_categories", categoryId)

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      throw treatmentsError
    }

    const affectedTreatments = treatments || []
    const activeTreatments = affectedTreatments.filter((t) => t.is_active).length
    const inactiveTreatments = affectedTreatments.filter((t) => !t.is_active).length

    // Get visit history impact
    let totalVisits = 0
    let recentVisits = 0

    if (affectedTreatments.length > 0) {
      const treatmentIds = affectedTreatments.map((t) => t.id)

      // Count total visits that include these treatments
      const { count: totalVisitCount } = await supabase
        .from("first_visit_forms")
        .select("*", { count: "exact", head: true })
        .overlaps("selected_treatments", treatmentIds)

      totalVisits = totalVisitCount || 0

      // Count recent visits (last 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const { count: recentVisitCount } = await supabase
        .from("first_visit_forms")
        .select("*", { count: "exact", head: true })
        .overlaps("selected_treatments", treatmentIds)
        .gte("created_at", thirtyDaysAgo.toISOString())

      recentVisits = recentVisitCount || 0
    }

    // Determine if deletion is allowed and generate recommendations
    const canDelete = affectedTreatments.length === 0
    const recommendations: string[] = []

    if (!canDelete) {
      recommendations.push("Cannot delete category: treatments are assigned to this category")
      recommendations.push("Treatments must have a category assigned")

      if (activeTreatments > 0) {
        recommendations.push(`Reassign ${activeTreatments} active treatment(s) to another category first`)
      }

      if (inactiveTreatments > 0) {
        recommendations.push(`${inactiveTreatments} inactive treatment(s) also need reassignment`)
      }

      if (totalVisits > 0) {
        recommendations.push(`${totalVisits} client visit(s) in history reference these treatments`)
        recommendations.push("Historical visit data will be preserved regardless of category changes")
      }

      recommendations.push("Create a new category or use an existing one for reassignment")
    } else {
      recommendations.push("Safe to delete: no treatments are assigned to this category")
    }

    return {
      canDelete,
      category,
      affectedTreatments,
      totalTreatments: affectedTreatments.length,
      activeTreatments,
      inactiveTreatments,
      visitHistory: {
        totalVisits,
        recentVisits,
      },
      recommendations,
    }
  } catch (error) {
    console.error("Error in getCategoryDeletionImpact:", error)
    throw error
  }
}

// Delete category with comprehensive checks
export async function deleteCategory(id: string): Promise<void> {
  try {
    console.log("Attempting to delete category:", id)

    // Get deletion impact analysis
    const impact = await getCategoryDeletionImpact(id)

    if (!impact.canDelete) {
      const errorMessage = `Cannot delete category "${impact.category.name}": ${impact.totalTreatments} treatment(s) are assigned to this category. Treatments must have a category assigned. Please reassign treatments to another category first.`
      throw new Error(errorMessage)
    }

    // Perform soft delete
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

    console.log("Category successfully deleted (soft delete)")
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

    // Only count treatments (addons are not directly related to categories)
    const { count: treatmentCount } = await supabase
      .from("treatments")
      .select("*", { count: "exact", head: true })
      .eq("treatment_categories", categoryId)
      .eq("is_active", true)

    return {
      ...category,
      treatment_count: treatmentCount || 0,
      addon_count: 0, // Addons are related to treatments, not categories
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
    try {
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
    } catch (error) {
      console.error("Error checking for duplicate category name:", error)
      // Don't add error to prevent validation from failing due to database issues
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

// Helper function to get all categories for reassignment
export async function getCategoriesForReassignment(excludeCategoryId?: string): Promise<TreatmentCategory[]> {
  try {
    let query = supabase
      .from("treatment_categories")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (excludeCategoryId) {
      query = query.neq("id", excludeCategoryId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching categories for reassignment:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getCategoriesForReassignment:", error)
    throw error
  }
}

// Bulk reassign treatments to a new category
export async function reassignTreatmentsToCategory(treatmentIds: string[], newCategoryId: string): Promise<void> {
  try {
    console.log("Reassigning treatments:", treatmentIds, "to category:", newCategoryId)

    // Validate new category exists
    const newCategory = await getCategoryById(newCategoryId)
    if (!newCategory) {
      throw new Error("Target category not found")
    }

    // Update all treatments
    const { error } = await supabase
      .from("treatments")
      .update({
        treatment_categories: newCategoryId,
        updated_at: new Date().toISOString(),
      })
      .in("id", treatmentIds)

    if (error) {
      console.error("Error reassigning treatments:", error)
      throw error
    }

    console.log("Successfully reassigned treatments to new category")
  } catch (error) {
    console.error("Error in reassignTreatmentsToCategory:", error)
    throw error
  }
}
