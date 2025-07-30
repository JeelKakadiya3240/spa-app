import { createClient } from "@/lib/supabase"

const supabase = createClient()

export type TreatmentAddon = {
  id: string
  created_at: string
  name: string
  description: string | null
  price?: number // Make this optional since it might not exist in DB
  base_price: number
  duration: number
  treatment_id: string | null
  associated_treatments?: string[]
  is_active: boolean
  deleted_at?: string | null
  consent_required?: boolean
  consent_text?: string | null
}

// Treatment Addon CRUD operations
export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    // First, try to get the table structure to see what columns exist
    const { data: testData, error: testError } = await supabase.from("treatment_addons").select("*").limit(1)

    if (testError) {
      console.error("Treatment addons table error:", testError)
      // If table doesn't exist, return empty array
      if (testError.message.includes("does not exist") || testError.message.includes("relation")) {
        console.log("Treatment addons table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(testError.message)
    }

    // Now get all addons, filtering by deleted_at only if the column exists
    let query = supabase.from("treatment_addons").select("*")

    // Check if we have any data to determine column structure
    if (testData && testData.length > 0) {
      const firstRow = testData[0]
      // Only filter by deleted_at if the column exists
      if ("deleted_at" in firstRow) {
        query = query.is("deleted_at", null)
      }
      // Only filter by is_active if the column exists
      if ("is_active" in firstRow) {
        query = query.eq("is_active", true)
      }
    }

    const { data: addons, error } = await query.order("name")

    if (error) {
      console.error("Error fetching treatment addons:", error)
      throw new Error(error.message)
    }

    if (!addons || addons.length === 0) {
      return []
    }

    // Try to get treatment associations if the table exists
    let treatmentAssociations: any[] = []
    try {
      const { data: associationsData, error: associationsError } = await supabase
        .from("treatment_addon_associations")
        .select("*")
        .in(
          "addon_id",
          addons.map((a) => a.id),
        )

      if (!associationsError && associationsData) {
        treatmentAssociations = associationsData
        console.log(`📍 Found ${associationsData.length} treatment associations for ${addons.length} addons`)
      } else {
        console.log("Treatment addon associations table not found or empty, skipping...")
      }
    } catch (err) {
      console.log("Treatment addon associations table doesn't exist yet, skipping...")
    }

    // Combine the data
    const enrichedAddons = addons.map((addon) => ({
      ...addon,
      associated_treatments: treatmentAssociations
        .filter((ta) => ta.addon_id === addon.id)
        .map((ta) => ta.treatment_id),
    }))

    return enrichedAddons
  } catch (err) {
    console.error("Error in getTreatmentAddons:", err)
    // Return empty array instead of throwing to prevent page crashes
    return []
  }
}

export async function createTreatmentAddon(addonData: Partial<TreatmentAddon>) {
  try {
    const { associated_treatments, ...mainData } = addonData as any

    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      name: mainData.name?.trim() || "",
      description: mainData.description?.trim() || null,
      base_price: mainData.base_price || 0,
      duration: mainData.duration || 0,
      treatment_id: mainData.treatment_id?.trim() || null,
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
      consent_required: mainData.consent_required || false,
      consent_text: mainData.consent_text?.trim() || null,
    }

    console.log("🔄 Creating treatment addon with clean data:", cleanData)

    const { data: addon, error } = await supabase.from("treatment_addons").insert([cleanData]).select().single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw new Error(error.message)
    }

    console.log("✅ Treatment addon created successfully:", addon.id)

    // Create treatment associations if provided
    if (associated_treatments && associated_treatments.length > 0) {
      const associationsData = associated_treatments
        .filter((treatmentId: string) => treatmentId?.trim())
        .map((treatmentId: string) => ({
          addon_id: addon.id,
          treatment_id: treatmentId.trim(),
        }))

      if (associationsData.length > 0) {
        console.log("📝 Creating treatment associations for new addon:", associationsData)

        try {
          const { error: associationsError } = await supabase
            .from("treatment_addon_associations")
            .insert(associationsData)

          if (associationsError) {
            console.error("Error creating treatment addon associations:", associationsError)
            // Don't throw here, just log the error
            console.warn("Failed to save treatment associations, but addon was created successfully")
          } else {
            console.log(`✅ Successfully created ${associationsData.length} treatment associations`)
          }
        } catch (err) {
          console.error("Error inserting treatment associations:", err)
          console.warn("Treatment associations table might not exist yet")
        }
      }
    }

    return addon
  } catch (err) {
    console.error("Error in createTreatmentAddon:", err)
    throw new Error("Failed to create treatment addon")
  }
}

export async function updateTreatmentAddon(id: string, addonData: Partial<TreatmentAddon>) {
  try {
    const { associated_treatments, ...mainData } = addonData as any

    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      name: mainData.name?.trim() || "",
      description: mainData.description?.trim() || null,
      base_price: mainData.base_price || 0,
      duration: mainData.duration || 0,
      treatment_id: mainData.treatment_id?.trim() || null,
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
      consent_required: mainData.consent_required || false,
      consent_text: mainData.consent_text?.trim() || null,
    }

    console.log("🔄 Updating treatment addon with clean data:", cleanData)

    const { data: addon, error } = await supabase
      .from("treatment_addons")
      .update(cleanData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw new Error(error.message)
    }

    console.log("✅ Treatment addon updated successfully:", addon.id)

    // Update treatment associations if provided
    if (associated_treatments !== undefined) {
      console.log("🔄 Processing treatment associations for addon:", id)
      console.log("🔍 Raw associations to update:", associated_treatments)

      try {
        // First, delete existing associations for this addon
        console.log("🗑️ Deleting existing treatment associations for addon:", id)
        const { error: deleteError } = await supabase.from("treatment_addon_associations").delete().eq("addon_id", id)

        if (deleteError) {
          console.error("Error deleting existing treatment addon associations:", deleteError)
          // Continue anyway, don't throw
        }

        // Then create new associations
        if (associated_treatments && associated_treatments.length > 0) {
          const associationsData = associated_treatments
            .filter((treatmentId: string) => treatmentId?.trim())
            .map((treatmentId: string) => ({
              addon_id: id,
              treatment_id: treatmentId.trim(),
            }))

          console.log("📝 Creating new treatment associations:", associationsData)

          if (associationsData.length > 0) {
            const { error: insertError } = await supabase.from("treatment_addon_associations").insert(associationsData)

            if (insertError) {
              console.error("Error inserting new treatment addon associations:", insertError)
              // Don't throw here, just log the error
              console.warn("Failed to save treatment associations, but addon was updated successfully")
            } else {
              console.log(`✅ Successfully updated ${associationsData.length} treatment associations for addon ${id}`)
            }
          }
        } else {
          console.log(`ℹ️ No treatment associations to insert for addon ${id}`)
        }
      } catch (err) {
        console.error("Error handling treatment associations:", err)
        console.warn("Treatment associations table might not exist yet")
      }
    } else {
      console.log("ℹ️ No treatment associations provided for update")
    }

    return addon
  } catch (err) {
    console.error("Error in updateTreatmentAddon:", err)
    throw new Error("Failed to update treatment addon")
  }
}

export async function deleteTreatmentAddon(id: string) {
  try {
    // First delete any treatment associations
    try {
      const { error: associationsError } = await supabase
        .from("treatment_addon_associations")
        .delete()
        .eq("addon_id", id)

      if (associationsError) {
        console.warn("Error deleting treatment addon associations:", associationsError)
        // Continue anyway
      }
    } catch (err) {
      console.log("Treatment associations table might not exist, skipping...")
    }

    // First check if deleted_at column exists
    const { data: testData, error: testError } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("id", id)
      .limit(1)

    if (testError) {
      console.error("Error checking treatment addon:", testError)
      throw new Error(testError.message)
    }

    if (testData && testData.length > 0) {
      const firstRow = testData[0]
      const updateData: any = {}

      // Set is_active to false if column exists
      if ("is_active" in firstRow) {
        updateData.is_active = false
      }

      // Set deleted_at if column exists
      if ("deleted_at" in firstRow) {
        updateData.deleted_at = new Date().toISOString()
      }

      // If no soft delete columns exist, do hard delete
      if (Object.keys(updateData).length === 0) {
        const { error } = await supabase.from("treatment_addons").delete().eq("id", id)
        if (error) {
          console.error("Error hard deleting treatment addon:", error)
          throw new Error(error.message)
        }
      } else {
        const { error } = await supabase.from("treatment_addons").update(updateData).eq("id", id)
        if (error) {
          console.error("Error soft deleting treatment addon:", error)
          throw new Error(error.message)
        }
      }
    }

    return true
  } catch (err) {
    console.error("Error in deleteTreatmentAddon:", err)
    throw new Error("Failed to delete treatment addon")
  }
}
