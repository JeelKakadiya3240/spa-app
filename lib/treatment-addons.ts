"use server"

import { createClient } from "@supabase/supabase-js"

export interface TreatmentAddon {
  id: string
  name: string
  description?: string | null
  base_price: number
  duration: number
  is_active: boolean
  consent_required?: boolean
  consent_text?: string | null
  created_at: string
  updated_at: string
  associated_treatments?: string[] // This is a virtual field, not stored in the database
}

export interface TreatmentAddonAssociation {
  id: string
  addon_id: string
  treatment_id: string
  created_at: string
  updated_at: string
  is_active: boolean
}

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    console.log("🔄 Fetching treatment addons...")

    // First get all addons
    const { data: addons, error: addonsError } = await supabaseAdmin.from("treatment_addons").select("*").order("name")

    if (addonsError) {
      console.error("❌ Error fetching addons:", addonsError)
      throw new Error(addonsError.message)
    }

    console.log("📊 Raw addons data:", addons)

    // Then get all ACTIVE associations
    const { data: associations, error: associationsError } = await supabaseAdmin
      .from("treatment_addon_associations")
      .select("addon_id, treatment_id")
      .eq("is_active", true) // Only get active associations

    if (associationsError) {
      console.error("❌ Error fetching associations:", associationsError)
      // Don't throw error, just log it and continue without associations
      console.warn("Continuing without associations data")
    }

    console.log("📊 Raw associations data:", associations)

    // Map associations to addons
    const addonsWithAssociations = (addons || []).map((addon) => {
      const addonAssociations = (associations || [])
        .filter((assoc) => assoc.addon_id === addon.id)
        .map((assoc) => assoc.treatment_id)

      console.log(`🔍 Addon ${addon.name} (${addon.id}) has associations:`, addonAssociations)

      return {
        ...addon,
        associated_treatments: addonAssociations,
      }
    })

    console.log(`✅ Fetched ${addonsWithAssociations.length} treatment addons with associations`)
    return addonsWithAssociations
  } catch (error) {
    console.error("❌ Error in getTreatmentAddons:", error)
    throw error
  }
}

export async function getTreatmentAddon(addonId: string): Promise<TreatmentAddon | null> {
  try {
    console.log("🔄 Fetching single treatment addon:", addonId)

    // Get the addon
    const { data: addon, error: addonError } = await supabaseAdmin
      .from("treatment_addons")
      .select("*")
      .eq("id", addonId)
      .single()

    if (addonError) {
      console.error("❌ Error fetching addon:", addonError)
      throw new Error(addonError.message)
    }

    if (!addon) {
      console.log("❌ Addon not found:", addonId)
      return null
    }

    console.log("📊 Single addon data:", addon)

    // Get ACTIVE associations for this addon
    const { data: associations, error: associationsError } = await supabaseAdmin
      .from("treatment_addon_associations")
      .select("treatment_id")
      .eq("addon_id", addonId)
      .eq("is_active", true) // Only get active associations

    if (associationsError) {
      console.error("❌ Error fetching associations for addon:", associationsError)
      // Continue without associations
    }

    const associatedTreatments = (associations || []).map((assoc) => assoc.treatment_id)
    console.log(`🔍 Single addon ${addon.name} has associations:`, associatedTreatments)

    return {
      ...addon,
      associated_treatments: associatedTreatments,
    }
  } catch (error) {
    console.error("❌ Error in getTreatmentAddon:", error)
    throw error
  }
}

export async function createTreatmentAddon(addonData: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    console.log("🔄 Creating treatment addon:", addonData.name)
    console.log("🔄 Addon data:", addonData)

    const { associated_treatments, ...addonFields } = addonData

    // Create the addon - exclude associated_treatments as it's not a column in the table
    const { data: newAddon, error: addonError } = await supabaseAdmin
      .from("treatment_addons")
      .insert([
        {
          name: addonFields.name,
          description: addonFields.description,
          base_price: addonFields.base_price,
          duration: addonFields.duration,
          consent_required: addonFields.consent_required,
          consent_text: addonFields.consent_text,
          is_active: addonFields.is_active,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (addonError) {
      console.error("❌ Error creating addon:", addonError)
      throw new Error(addonError.message)
    }

    console.log("✅ Created addon:", newAddon)

    // Create associations if provided
    if (associated_treatments && associated_treatments.length > 0) {
      console.log("🔄 Creating associations:", associated_treatments)

      const associations = associated_treatments.map((treatmentId) => ({
        addon_id: newAddon.id,
        treatment_id: treatmentId,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: associationError } = await supabaseAdmin.from("treatment_addon_associations").insert(associations)

      if (associationError) {
        console.error("❌ Error creating associations:", associationError)
        // Don't throw error, addon was created successfully
        console.warn("Addon created but associations failed")
      } else {
        console.log("✅ Created associations successfully")
      }
    }

    console.log("✅ Treatment addon created successfully")
    return { ...newAddon, associated_treatments: associated_treatments || [] }
  } catch (error) {
    console.error("❌ Error in createTreatmentAddon:", error)
    throw error
  }
}

export async function updateTreatmentAddon(addonId: string, updates: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    console.log("🔄 Updating treatment addon:", addonId)
    console.log("🔄 Update data:", updates)

    const { associated_treatments, ...addonFields } = updates

    // Update the addon - exclude associated_treatments as it's not a column in the table
    const { data: updatedAddon, error: addonError } = await supabaseAdmin
      .from("treatment_addons")
      .update({
        name: addonFields.name,
        description: addonFields.description,
        base_price: addonFields.base_price,
        duration: addonFields.duration,
        consent_required: addonFields.consent_required,
        consent_text: addonFields.consent_text,
        is_active: addonFields.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", addonId)
      .select()
      .single()

    if (addonError) {
      console.error("❌ Error updating addon:", addonError)
      throw new Error(addonError.message)
    }

    console.log("✅ Updated addon:", updatedAddon)

    // Update associations if provided
    if (associated_treatments !== undefined) {
      console.log("🔄 Updating associations to:", associated_treatments)

      // Get all existing associations for this addon (both active and inactive)
      const { data: existingAssociations, error: fetchError } = await supabaseAdmin
        .from("treatment_addon_associations")
        .select("id, treatment_id, is_active")
        .eq("addon_id", addonId)

      if (fetchError) {
        console.error("❌ Error fetching existing associations:", fetchError)
        throw new Error(fetchError.message)
      }

      console.log("📊 Existing associations:", existingAssociations)

      const currentTreatmentIds = new Set(associated_treatments || [])
      const existingTreatmentIds = new Set((existingAssociations || []).map((assoc) => assoc.treatment_id))

      // Process each existing association
      for (const existingAssoc of existingAssociations || []) {
        const shouldBeActive = currentTreatmentIds.has(existingAssoc.treatment_id)

        if (existingAssoc.is_active !== shouldBeActive) {
          console.log(`🔄 Updating association ${existingAssoc.id}: is_active = ${shouldBeActive}`)

          const { error: updateError } = await supabaseAdmin
            .from("treatment_addon_associations")
            .update({
              is_active: shouldBeActive,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingAssoc.id)

          if (updateError) {
            console.error("❌ Error updating association:", updateError)
            // Continue with other associations
          }
        }
      }

      // Create new associations for treatments that don't exist yet
      const newTreatmentIds = Array.from(currentTreatmentIds).filter(
        (treatmentId) => !existingTreatmentIds.has(treatmentId),
      )

      if (newTreatmentIds.length > 0) {
        console.log("🔄 Creating new associations for treatments:", newTreatmentIds)

        const newAssociations = newTreatmentIds.map((treatmentId) => ({
          addon_id: addonId,
          treatment_id: treatmentId,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))

        const { error: insertError } = await supabaseAdmin.from("treatment_addon_associations").insert(newAssociations)

        if (insertError) {
          console.error("❌ Error creating new associations:", insertError)
          throw new Error(insertError.message)
        } else {
          console.log("✅ Created new associations successfully")
        }
      }
    }

    console.log("✅ Treatment addon updated successfully")
    return { ...updatedAddon, associated_treatments: associated_treatments || [] }
  } catch (error) {
    console.error("❌ Error in updateTreatmentAddon:", error)
    throw error
  }
}

export async function deleteTreatmentAddon(addonId: string): Promise<boolean> {
  try {
    console.log("🔄 Deleting treatment addon:", addonId)

    // Soft delete associations first by setting is_active = false
    const { error: associationsError } = await supabaseAdmin
      .from("treatment_addon_associations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("addon_id", addonId)

    if (associationsError) {
      console.error("❌ Error deactivating addon associations:", associationsError)
      // Continue anyway to try to delete the addon
    }

    // Soft delete the addon
    const { error } = await supabaseAdmin
      .from("treatment_addons")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", addonId)

    if (error) {
      console.error("❌ Error deleting addon:", error)
      throw new Error(error.message)
    }

    console.log("✅ Treatment addon deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deleteTreatmentAddon:", error)
    throw error
  }
}

export async function getAddonsByTreatment(treatmentId: string): Promise<TreatmentAddon[]> {
  try {
    console.log("🔄 Fetching addons for treatment:", treatmentId)

    const { data: associations, error: associationsError } = await supabaseAdmin
      .from("treatment_addon_associations")
      .select(`
        addon_id,
        treatment_addons (*)
      `)
      .eq("treatment_id", treatmentId)
      .eq("is_active", true) // Only get active associations

    if (associationsError) {
      console.error("❌ Error fetching treatment addons:", associationsError)
      throw new Error(associationsError.message)
    }

    const addons = (associations || [])
      .map((assoc: any) => assoc.treatment_addons)
      .filter((addon) => addon && addon.is_active)

    console.log(`✅ Found ${addons.length} addons for treatment`)
    return addons
  } catch (error) {
    console.error("❌ Error in getAddonsByTreatment:", error)
    throw error
  }
}

export async function getAvailableAddons(): Promise<TreatmentAddon[]> {
  try {
    console.log("🔄 Fetching available addons...")

    // Get addons that have no treatment associations (available for all treatments)
    const { data: allAddons, error: addonsError } = await supabaseAdmin
      .from("treatment_addons")
      .select("*")
      .eq("is_active", true)

    if (addonsError) {
      console.error("❌ Error fetching addons:", addonsError)
      throw new Error(addonsError.message)
    }

    const { data: associations, error: associationsError } = await supabaseAdmin
      .from("treatment_addon_associations")
      .select("addon_id")
      .eq("is_active", true) // Only get active associations

    if (associationsError) {
      console.error("❌ Error fetching associations:", associationsError)
      // Continue without associations
    }

    const associatedAddonIds = new Set((associations || []).map((assoc) => assoc.addon_id))
    const availableAddons = (allAddons || []).filter((addon) => !associatedAddonIds.has(addon.id))

    console.log(`✅ Found ${availableAddons.length} available addons`)
    return availableAddons
  } catch (error) {
    console.error("❌ Error in getAvailableAddons:", error)
    throw error
  }
}
