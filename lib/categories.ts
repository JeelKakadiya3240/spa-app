import { createClient } from "@/lib/supabase"

const supabase = createClient()

export type Category = {
  id: string
  name: string
  description: string | null
  color: string
  icon: string | null
  is_active: boolean
  display_order?: number
  created_at: string
  updated_at: string
}

export async function getCategories(): Promise<Category[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Error fetching categories:", error)
      if (error.message.includes("does not exist") || error.message.includes("relation")) {
        console.log("Categories table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(error.message)
    }

    return data || []
  } catch (err) {
    console.error("Error in getCategories:", err)
    return []
  }
}

export async function createCategory(categoryData: Partial<Category>) {
  try {
    const cleanData = {
      name: categoryData.name?.trim() || "",
      description: categoryData.description?.trim() || null,
      color: categoryData.color || "#3b82f6",
      icon: categoryData.icon?.trim() || null,
      is_active: categoryData.is_active !== undefined ? categoryData.is_active : true,
      display_order: categoryData.display_order || 0,
    }

    const { data, error } = await supabase.from("treatment_categories").insert([cleanData]).select().single()

    if (error) {
      console.error("Error creating category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in createCategory:", err)
    throw new Error("Failed to create category")
  }
}

export async function updateCategory(id: string, categoryData: Partial<Category>) {
  try {
    const cleanData = {
      name: categoryData.name?.trim() || "",
      description: categoryData.description?.trim() || null,
      color: categoryData.color || "#3b82f6",
      icon: categoryData.icon?.trim() || null,
      is_active: categoryData.is_active !== undefined ? categoryData.is_active : true,
    }

    const { data, error } = await supabase.from("treatment_categories").update(cleanData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in updateCategory:", err)
    throw new Error("Failed to update category")
  }
}

export async function deleteCategory(id: string) {
  try {
    const { error } = await supabase.from("treatment_categories").update({ is_active: false }).eq("id", id)

    if (error) {
      console.error("Error deleting category:", error)
      throw new Error(error.message)
    }

    return true
  } catch (err) {
    console.error("Error in deleteCategory:", err)
    throw new Error("Failed to delete category")
  }
}
