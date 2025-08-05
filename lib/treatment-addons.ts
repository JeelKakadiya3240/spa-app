import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

export interface TreatmentAddon {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  treatment_id?: string
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

export interface CreateTreatmentAddonData {
  name: string
  description?: string | null
  base_price: number
  duration: number
  treatment_id?: string | null
  is_active: boolean
  consent_required?: boolean
  consent_text?: string | null
}

export interface UpdateTreatmentAddonData extends CreateTreatmentAddonData {}

export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase.from("treatment_addons").select("*").order("name")

    if (error) {
      console.error("Error fetching treatment addons:", error)
      throw new Error(`Failed to fetch treatment addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatmentAddons:", error)
    throw error
  }
}

export async function getActiveTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase.from("treatment_addons").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching active treatment addons:", error)
      throw new Error(`Failed to fetch active treatment addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getActiveTreatmentAddons:", error)
    throw error
  }
}

export async function getTreatmentAddonById(id: string): Promise<TreatmentAddon | null> {
  try {
    const { data, error } = await supabase.from("treatment_addons").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching treatment addon:", error)
      throw new Error(`Failed to fetch treatment addon: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error in getTreatmentAddonById:", error)
    throw error
  }
}

export async function getTreatmentAddonsByTreatmentId(treatmentId: string): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .or(`treatment_id.eq.${treatmentId},treatment_id.is.null`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching treatment addons by treatment:", error)
      throw new Error(`Failed to fetch treatment addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatmentAddonsByTreatmentId:", error)
    throw error
  }
}

export async function createTreatmentAddon(addonData: CreateTreatmentAddonData): Promise<TreatmentAddon> {
  try {
    console.log("Creating treatment addon with data:", addonData)

    const { data, error } = await supabase
      .from("treatment_addons")
      .insert([
        {
          name: addonData.name.trim(),
          description: addonData.description?.trim() || null,
          base_price: addonData.base_price,
          duration: addonData.duration,
          treatment_id: addonData.treatment_id || null,
          is_active: addonData.is_active,
          consent_required: addonData.consent_required || false,
          consent_text: addonData.consent_text?.trim() || null,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw new Error(`Failed to create treatment addon: ${error.message}`)
    }

    console.log("Created treatment addon:", data)
    return data
  } catch (error) {
    console.error("Error in createTreatmentAddon:", error)
    throw error
  }
}

export async function updateTreatmentAddon(id: string, addonData: UpdateTreatmentAddonData): Promise<TreatmentAddon> {
  try {
    console.log("Updating treatment addon:", id, "with data:", addonData)

    const { data, error } = await supabase
      .from("treatment_addons")
      .update({
        name: addonData.name.trim(),
        description: addonData.description?.trim() || null,
        base_price: addonData.base_price,
        duration: addonData.duration,
        treatment_id: addonData.treatment_id || null,
        is_active: addonData.is_active,
        consent_required: addonData.consent_required || false,
        consent_text: addonData.consent_text?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw new Error(`Failed to update treatment addon: ${error.message}`)
    }

    console.log("Updated treatment addon:", data)
    return data
  } catch (error) {
    console.error("Error in updateTreatmentAddon:", error)
    throw error
  }
}

export async function deleteTreatmentAddon(id: string): Promise<void> {
  try {
    console.log("Soft deleting treatment addon:", id)

    // Use soft delete by setting is_active to false
    const { error } = await supabase
      .from("treatment_addons")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting treatment addon:", error)
      throw new Error(`Failed to delete treatment addon: ${error.message}`)
    }

    console.log("Soft deleted treatment addon:", id)
  } catch (error) {
    console.error("Error in deleteTreatmentAddon:", error)
    throw error
  }
}

export async function hardDeleteTreatmentAddon(id: string): Promise<void> {
  try {
    console.log("Hard deleting treatment addon:", id)

    const { error } = await supabase.from("treatment_addons").delete().eq("id", id)

    if (error) {
      console.error("Error hard deleting treatment addon:", error)
      throw new Error(`Failed to hard delete treatment addon: ${error.message}`)
    }

    console.log("Hard deleted treatment addon:", id)
  } catch (error) {
    console.error("Error in hardDeleteTreatmentAddon:", error)
    throw error
  }
}

export async function searchTreatmentAddons(query: string): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error searching treatment addons:", error)
      throw new Error(`Failed to search treatment addons: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error in searchTreatmentAddons:", error)
    throw error
  }
}

export async function toggleTreatmentAddonStatus(id: string, isActive: boolean): Promise<TreatmentAddon> {
  try {
    console.log("Toggling treatment addon status:", id, "to", isActive)

    const { data, error } = await supabase
      .from("treatment_addons")
      .update({
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error toggling treatment addon status:", error)
      throw new Error(`Failed to toggle treatment addon status: ${error.message}`)
    }

    console.log("Toggled treatment addon status:", data)
    return data
  } catch (error) {
    console.error("Error in toggleTreatmentAddonStatus:", error)
    throw error
  }
}

export async function bulkUpdateTreatmentAddons(
  updates: Array<{ id: string; data: Partial<UpdateTreatmentAddonData> }>,
): Promise<TreatmentAddon[]> {
  try {
    console.log("Bulk updating treatment addons:", updates)

    const results: TreatmentAddon[] = []

    for (const update of updates) {
      const { data, error } = await supabase
        .from("treatment_addons")
        .update({
          ...update.data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", update.id)
        .select()
        .single()

      if (error) {
        console.error(`Error updating treatment addon ${update.id}:`, error)
        throw new Error(`Failed to update treatment addon ${update.id}: ${error.message}`)
      }

      results.push(data)
    }

    console.log("Bulk updated treatment addons:", results)
    return results
  } catch (error) {
    console.error("Error in bulkUpdateTreatmentAddons:", error)
    throw error
  }
}
