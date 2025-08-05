import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration_minutes: number
  requires_consent: boolean
  consent_text?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TreatmentAddonAssociation {
  id: string
  treatment_id: string
  addon_id: string
  is_required: boolean
  created_at: string
}

export interface CreateTreatmentAddonData {
  name: string
  description: string
  price: number
  duration_minutes: number
  requires_consent: boolean
  consent_text?: string
  is_active?: boolean
}

export interface UpdateTreatmentAddonData extends Partial<CreateTreatmentAddonData> {
  id: string
}

export async function getTreatmentAddons() {
  try {
    const { data: addons, error } = await supabase
      .from("treatment_addons")
      .select(`
        *,
        treatment_addon_associations!inner(
          treatment_id
        )
      `)
      .eq("deleted_at", null)
      .order("name")

    if (error) {
      console.error("Error fetching treatment addons:", error)
      throw error
    }

    // Count treatment associations for each addon
    const addonsWithCounts =
      addons?.map((addon) => ({
        ...addon,
        treatment_count: addon.treatment_addon_associations?.length || 0,
      })) || []

    return { addons: addonsWithCounts, error: null }
  } catch (error) {
    console.error("Error in getTreatmentAddons:", error)
    return { addons: [], error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getTreatmentAddonById(id: string) {
  try {
    const { data: addon, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("id", id)
      .eq("deleted_at", null)
      .single()

    if (error) {
      console.error("Error fetching treatment addon:", error)
      throw error
    }

    return { addon, error: null }
  } catch (error) {
    console.error("Error in getTreatmentAddonById:", error)
    return { addon: null, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function createTreatmentAddon(data: CreateTreatmentAddonData) {
  try {
    const { data: addon, error } = await supabase
      .from("treatment_addons")
      .insert({
        ...data,
        is_active: data.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw error
    }

    return { addon, error: null }
  } catch (error) {
    console.error("Error in createTreatmentAddon:", error)
    return { addon: null, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function updateTreatmentAddon(data: UpdateTreatmentAddonData) {
  try {
    const { id, ...updateData } = data

    const { data: addon, error } = await supabase
      .from("treatment_addons")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("deleted_at", null)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw error
    }

    return { addon, error: null }
  } catch (error) {
    console.error("Error in updateTreatmentAddon:", error)
    return { addon: null, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function deleteTreatmentAddon(id: string) {
  try {
    // Soft delete - set deleted_at timestamp
    const { error } = await supabase
      .from("treatment_addons")
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting treatment addon:", error)
      throw error
    }

    // Also remove all associations
    const { error: associationError } = await supabase.from("treatment_addon_associations").delete().eq("addon_id", id)

    if (associationError) {
      console.error("Error removing addon associations:", associationError)
      // Don't throw here as the main deletion succeeded
    }

    return { error: null }
  } catch (error) {
    console.error("Error in deleteTreatmentAddon:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getTreatmentAddonAssociations(treatmentId?: string, addonId?: string) {
  try {
    let query = supabase.from("treatment_addon_associations").select(`
        *,
        treatments(id, name),
        treatment_addons(id, name, price, duration_minutes)
      `)

    if (treatmentId) {
      query = query.eq("treatment_id", treatmentId)
    }

    if (addonId) {
      query = query.eq("addon_id", addonId)
    }

    const { data: associations, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching treatment addon associations:", error)
      throw error
    }

    return { associations: associations || [], error: null }
  } catch (error) {
    console.error("Error in getTreatmentAddonAssociations:", error)
    return { associations: [], error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function createTreatmentAddonAssociation(treatmentId: string, addonId: string, isRequired = false) {
  try {
    // Check if association already exists
    const { data: existing } = await supabase
      .from("treatment_addon_associations")
      .select("id")
      .eq("treatment_id", treatmentId)
      .eq("addon_id", addonId)
      .single()

    if (existing) {
      return { association: null, error: "Association already exists" }
    }

    const { data: association, error } = await supabase
      .from("treatment_addon_associations")
      .insert({
        treatment_id: treatmentId,
        addon_id: addonId,
        is_required: isRequired,
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment addon association:", error)
      throw error
    }

    return { association, error: null }
  } catch (error) {
    console.error("Error in createTreatmentAddonAssociation:", error)
    return { association: null, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function deleteTreatmentAddonAssociation(treatmentId: string, addonId: string) {
  try {
    const { error } = await supabase
      .from("treatment_addon_associations")
      .delete()
      .eq("treatment_id", treatmentId)
      .eq("addon_id", addonId)

    if (error) {
      console.error("Error deleting treatment addon association:", error)
      throw error
    }

    return { error: null }
  } catch (error) {
    console.error("Error in deleteTreatmentAddonAssociation:", error)
    return { error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getAddonsForTreatment(treatmentId: string) {
  try {
    const { data: associations, error } = await supabase
      .from("treatment_addon_associations")
      .select(`
        *,
        treatment_addons(*)
      `)
      .eq("treatment_id", treatmentId)
      .eq("treatment_addons.deleted_at", null)

    if (error) {
      console.error("Error fetching addons for treatment:", error)
      throw error
    }

    const addons =
      associations?.map((assoc) => ({
        ...assoc.treatment_addons,
        is_required: assoc.is_required,
      })) || []

    return { addons, error: null }
  } catch (error) {
    console.error("Error in getAddonsForTreatment:", error)
    return { addons: [], error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function getTreatmentsForAddon(addonId: string) {
  try {
    const { data: associations, error } = await supabase
      .from("treatment_addon_associations")
      .select(`
        *,
        treatments(*)
      `)
      .eq("addon_id", addonId)
      .eq("treatments.deleted_at", null)

    if (error) {
      console.error("Error fetching treatments for addon:", error)
      throw error
    }

    const treatments =
      associations?.map((assoc) => ({
        ...assoc.treatments,
        is_required: assoc.is_required,
      })) || []

    return { treatments, error: null }
  } catch (error) {
    console.error("Error in getTreatmentsForAddon:", error)
    return { treatments: [], error: error instanceof Error ? error.message : "Unknown error" }
  }
}
