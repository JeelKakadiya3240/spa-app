"use server"

import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// Initialize Supabase client
const supabaseAdmin = createSupabaseClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
)

export type Treatment = {
  id: string
  created_at: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_categories: string | null
  consent_required: boolean
  consent_text: string | null
  is_active: boolean
  deleted_at?: string | null
  category?: {
    id: string
    name: string
    color: string
  }
  location_settings?: TreatmentLocationSetting[]
}

export type TreatmentLocationSetting = {
  id: string
  treatment_id: string
  location_id: string
  is_available: boolean
  price: number | null
  duration: number | null
  created_at: string
}

export type TreatmentAddon = {
  id: string
  created_at: string
  name: string
  description: string | null
  price: number
  base_price: number
  duration: number
  treatment_id: string | null
  is_active: boolean
  deleted_at?: string | null
  consent_required?: boolean
  consent_text?: string | null
}

export interface Client {
  id: string
  first_name: string
  last_name: string
  full_name: string
  email: string
  phone: string
  membership_number?: string
  qr_code?: string
  date_of_birth?: string
  preferred_location_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
  total_visits?: number
  last_visit?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  marketing_consent?: boolean
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  treatment_interests: string[]
  health_conditions?: string
  allergies?: string
  medications?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  marketing_consent: boolean
  referral_source?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface FormAnalytics {
  id: string
  form_type: string
  location_id?: string
  completion_time: number
  abandoned_at_step?: string
  referral_source?: string
  device_type?: string
  created_at: string
}

// REQUIRED EXPORT: Create Supabase client (now async)
export async function createClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Helper function to check if table exists and create it if needed
async function ensureTreatmentLocationSettingsTable() {
  try {
    // Try to query the table first to see if it exists
    const { data, error } = await supabaseAdmin.from("treatment_location_settings").select("id").limit(1)

    if (error) {
      if (error.message.includes("does not exist") || error.message.includes("relation")) {
        console.log("treatment_location_settings table doesn't exist, but we can't create it automatically")
        return false
      }
    }

    console.log("✅ treatment_location_settings table exists")
    return true
  } catch (err) {
    console.log("Could not check treatment_location_settings table:", err)
    return false
  }
}

// REQUIRED EXPORT: Get all treatments
export async function getTreatments(): Promise<Treatment[]> {
  try {
    // First, try to get the table structure to see what columns exist
    const { data: testData, error: testError } = await supabaseAdmin.from("treatments").select("*").limit(1)

    if (testError) {
      console.error("Treatments table error:", testError)
      // If table doesn't exist, return empty array
      if (testError.message.includes("does not exist") || testError.message.includes("relation")) {
        console.log("Treatments table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(testError.message)
    }

    // Now get all treatments - don't filter by is_active here, let the UI handle it
    let query = supabaseAdmin.from("treatments").select("*")

    // Check if we have any data to determine column structure
    if (testData && testData.length > 0) {
      const firstRow = testData[0]
      // Only filter by deleted_at if the column exists (soft delete)
      if ("deleted_at" in firstRow) {
        query = query.is("deleted_at", null)
      }
      // Don't filter by is_active here - we want both active and inactive treatments
    } else {
      // If no test data, try without filters first
      console.log("No test data found, querying without filters")
    }

    const { data: treatments, error: treatmentsError } = await query.order("name")

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      throw new Error(treatmentsError.message)
    }

    if (!treatments || treatments.length === 0) {
      return []
    }

    // Get categories for treatments that have them
    const treatmentIds = treatments.map((t) => t.id)
    const categoryIds = treatments
      .filter((t) => t.treatment_categories)
      .map((t) => t.treatment_categories)
      .filter(Boolean)

    let categories: any[] = []
    if (categoryIds.length > 0) {
      try {
        const { data: categoriesData, error: categoriesError } = await supabaseAdmin
          .from("treatment_categories")
          .select("*")
          .in("id", categoryIds)

        if (!categoriesError && categoriesData) {
          categories = categoriesData
        }
      } catch (err) {
        console.log("Categories table doesn't exist yet, skipping...")
      }
    }

    // Try to get location settings if the table exists
    let locationSettings: any[] = []
    try {
      const { data: settingsData, error: settingsError } = await supabaseAdmin
        .from("treatment_location_settings")
        .select("*")
        .in("treatment_id", treatmentIds)

      if (!settingsError && settingsData) {
        locationSettings = settingsData
        console.log(`📍 Found ${settingsData.length} location settings for ${treatmentIds.length} treatments`)
      } else {
        console.log("Location settings table not found or empty, skipping...")
      }
    } catch (err) {
      console.log("Location settings table doesn't exist yet, skipping...")
    }

    // Combine the data
    const enrichedTreatments = treatments.map((treatment) => ({
      ...treatment,
      category: categories.find((c) => c.id === treatment.treatment_categories),
      location_settings: locationSettings.filter((ls) => ls.treatment_id === treatment.id),
    }))

    return enrichedTreatments
  } catch (err) {
    console.error("Error in getTreatments:", err)
    // Return empty array instead of throwing to prevent page crashes
    return []
  }
}

// REQUIRED EXPORT: Create new treatment
export async function createTreatment(treatmentData: Partial<Treatment>): Promise<Treatment> {
  const { location_settings, category, locationSettings, ...mainData } = treatmentData as any

  try {
    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      ...mainData,
      treatment_categories: mainData.treatment_categories?.trim() || null,
      description: mainData.description?.trim() || null,
      consent_text: mainData.consent_text?.trim() || null,
      consent_required: mainData.consent_required || false,
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
    }

    console.log("🔄 Creating treatment with clean data:", cleanData)

    // Create the main treatment record
    const { data: treatment, error: treatmentError } = await supabaseAdmin
      .from("treatments")
      .insert([cleanData])
      .select()
      .single()

    if (treatmentError) {
      console.error("Error creating treatment:", treatmentError)
      throw new Error(treatmentError.message)
    }

    console.log("✅ Treatment created successfully:", treatment.id)

    // Create location settings if provided and table exists
    const settingsToCreate = locationSettings || location_settings
    if (settingsToCreate && settingsToCreate.length > 0) {
      const locationSettingsData = settingsToCreate
        .filter((setting: any) => setting.is_available === true && setting.location_id?.trim())
        .map((setting: any) => ({
          treatment_id: treatment.id,
          location_id: setting.location_id.trim(),
          is_available: true,
          price: setting.price || null,
          duration: setting.duration || null,
        }))

      if (locationSettingsData.length > 0) {
        console.log("📝 Creating location settings for new treatment:", locationSettingsData)

        // Check if the table exists first
        const tableExists = await ensureTreatmentLocationSettingsTable()

        if (tableExists) {
          try {
            const { error: settingsError } = await supabaseAdmin
              .from("treatment_location_settings")
              .insert(locationSettingsData)

            if (settingsError) {
              console.error("Error creating treatment location settings:", settingsError)
              throw new Error(`Failed to save location settings: ${settingsError.message}`)
            } else {
              console.log(`✅ Successfully created ${locationSettingsData.length} location settings`)
            }
          } catch (err) {
            console.error("Error inserting location settings:", err)
            throw new Error("Failed to save location settings")
          }
        } else {
          console.warn("treatment_location_settings table doesn't exist, skipping location settings")
        }
      }
    }

    return treatment
  } catch (err) {
    console.error("Error in createTreatment:", err)
    throw new Error("Failed to create treatment")
  }
}

// REQUIRED EXPORT: Update treatment
export async function updateTreatment(id: string, treatmentData: Partial<Treatment>): Promise<Treatment> {
  const { location_settings, category, locationSettings, ...mainData } = treatmentData as any

  try {
    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      ...mainData,
      treatment_categories: mainData.treatment_categories?.trim() || null,
      description: mainData.description?.trim() || null,
      consent_text: mainData.consent_text?.trim() || null,
    }

    console.log("🔄 Updating treatment with clean data:", cleanData)

    // Update the main treatment record
    const { data: treatment, error: treatmentError } = await supabaseAdmin
      .from("treatments")
      .update(cleanData)
      .eq("id", id)
      .select()
      .single()

    if (treatmentError) {
      console.error("Error updating treatment:", treatmentError)
      throw new Error(treatmentError.message)
    }

    console.log("✅ Treatment updated successfully:", treatment.id)

    // Update location settings if provided
    const settingsToUpdate = locationSettings || location_settings
    if (settingsToUpdate && Array.isArray(settingsToUpdate)) {
      console.log("🔄 Processing location settings for treatment:", id)
      console.log("🔍 Raw settings to update:", settingsToUpdate)

      // Check if the table exists first
      const tableExists = await ensureTreatmentLocationSettingsTable()

      if (tableExists) {
        try {
          // First, delete existing location settings for this treatment
          console.log("🗑️ Deleting existing location settings for treatment:", id)
          const { error: deleteError } = await supabaseAdmin
            .from("treatment_location_settings")
            .delete()
            .eq("treatment_id", id)

          if (deleteError) {
            console.error("Error deleting existing treatment location settings:", deleteError)
            // Continue anyway, don't throw
          }

          // Filter and prepare new location settings
          const availableSettings = settingsToUpdate.filter((setting: any) => {
            const isValid = setting.is_available === true && setting.location_id?.trim()
            console.log(
              `🔍 Setting for location ${setting.location_id}: available=${setting.is_available}, valid=${isValid}`,
            )
            return isValid
          })

          console.log("🔍 Filtered available settings:", availableSettings)

          // Then create new ones for locations that are available
          const locationSettingsData = availableSettings.map((setting: any) => ({
            treatment_id: id,
            location_id: setting.location_id.trim(),
            is_available: true,
            price: setting.price || null,
            duration: setting.duration || null,
          }))

          console.log("📝 Creating new location settings:", locationSettingsData)

          if (locationSettingsData.length > 0) {
            const { error: insertError } = await supabaseAdmin
              .from("treatment_location_settings")
              .insert(locationSettingsData)

            if (insertError) {
              console.error("Error inserting new treatment location settings:", insertError)
              throw new Error(`Failed to save location settings: ${insertError.message}`)
            } else {
              console.log(
                `✅ Successfully updated ${locationSettingsData.length} location settings for treatment ${id}`,
              )
            }
          } else {
            console.log(`ℹ️ No location settings to insert for treatment ${id}`)
          }
        } catch (err) {
          console.error("Error handling location settings:", err)
          throw new Error(`Failed to update location settings: ${err instanceof Error ? err.message : "Unknown error"}`)
        }
      } else {
        console.warn("treatment_location_settings table doesn't exist, skipping location settings update")
      }
    } else {
      console.log("ℹ️ No location settings provided for update")
    }

    return treatment
  } catch (err) {
    console.error("Error in updateTreatment:", err)
    throw new Error("Failed to update treatment")
  }
}

// REQUIRED EXPORT: Delete treatment
export async function deleteTreatment(id: string): Promise<boolean> {
  try {
    // First check if deleted_at column exists
    const { data: testData, error: testError } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("id", id)
      .limit(1)

    if (testError) {
      console.error("Error checking treatment:", testError)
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
        const { error } = await supabaseAdmin.from("treatments").delete().eq("id", id)
        if (error) {
          console.error("Error hard deleting treatment:", error)
          throw new Error(error.message)
        }
      } else {
        const { error } = await supabaseAdmin.from("treatments").update(updateData).eq("id", id)
        if (error) {
          console.error("Error soft deleting treatment:", error)
          throw new Error(error.message)
        }
      }
    }

    return true
  } catch (err) {
    console.error("Error in deleteTreatment:", err)
    throw new Error("Failed to delete treatment")
  }
}

// REQUIRED EXPORT: Get all treatment addons
export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    // First, try to get the table structure to see what columns exist
    const { data: testData, error: testError } = await supabaseAdmin.from("treatment_addons").select("*").limit(1)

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
    let query = supabaseAdmin.from("treatment_addons").select("*")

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

    const { data, error } = await query.order("name")

    if (error) {
      console.error("Error fetching treatment addons:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (err) {
    console.error("Error in getTreatmentAddons:", err)
    // Return empty array instead of throwing to prevent page crashes
    return []
  }
}

// REQUIRED EXPORT: Create client profile
export async function createClientProfile(clientData: {
  first_name: string
  last_name: string
  email: string
  phone: string
  date_of_birth?: string
  preferred_location_id?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  allergies?: string
  medications?: string
  marketing_consent?: boolean
}): Promise<Client> {
  try {
    // Generate membership number and QR code
    const year = new Date().getFullYear()
    const randomNum = Math.floor(Math.random() * 1000000)
      .toString()
      .padStart(6, "0")
    const membershipNumber = `SPA-${year}-${randomNum}`
    const qrCode = `QR-${membershipNumber}`

    const newClient = {
      ...clientData,
      full_name: `${clientData.first_name} ${clientData.last_name}`,
      membership_number: membershipNumber,
      qr_code: qrCode,
      is_active: true,
      total_visits: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin.from("client_profiles").insert([newClient]).select().single()

    if (error) {
      console.error("Error creating client profile:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in createClientProfile:", error)
    throw error
  }
}

// Create treatment addon
export async function createTreatmentAddon(addonData: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      name: addonData.name?.trim() || "",
      description: addonData.description?.trim() || null,
      base_price: addonData.base_price || 0,
      price: addonData.base_price || 0, // Set price same as base_price
      duration: addonData.duration || 0,
      treatment_id: addonData.treatment_id?.trim() || null,
      is_active: addonData.is_active !== undefined ? addonData.is_active : true,
      consent_required: addonData.consent_required || false,
      consent_text: addonData.consent_text?.trim() || null,
    }

    const { data, error } = await supabaseAdmin.from("treatment_addons").insert([cleanData]).select().single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in createTreatmentAddon:", err)
    throw new Error("Failed to create treatment addon")
  }
}

// Update treatment addon
export async function updateTreatmentAddon(id: string, addonData: Partial<TreatmentAddon>): Promise<TreatmentAddon> {
  try {
    // Clean the data - convert empty strings to null for UUID fields and optional fields
    const cleanData = {
      name: addonData.name?.trim() || "",
      description: addonData.description?.trim() || null,
      base_price: addonData.base_price || 0,
      price: addonData.base_price || 0, // Set price same as base_price
      duration: addonData.duration || 0,
      treatment_id: addonData.treatment_id?.trim() || null,
      is_active: addonData.is_active !== undefined ? addonData.is_active : true,
      consent_required: addonData.consent_required || false,
      consent_text: addonData.consent_text?.trim() || null,
    }

    const { data, error } = await supabaseAdmin
      .from("treatment_addons")
      .update(cleanData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in updateTreatmentAddon:", err)
    throw new Error("Failed to update treatment addon")
  }
}

// Delete treatment addon
export async function deleteTreatmentAddon(id: string): Promise<boolean> {
  try {
    // First check if deleted_at column exists
    const { data: testData, error: testError } = await supabaseAdmin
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
        const { error } = await supabaseAdmin.from("treatment_addons").delete().eq("id", id)
        if (error) {
          console.error("Error hard deleting treatment addon:", error)
          throw new Error(error.message)
        }
      } else {
        const { error } = await supabaseAdmin.from("treatment_addons").update(updateData).eq("id", id)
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

// Export missing functions for compatibility
export async function getAllTreatments(): Promise<Treatment[]> {
  return getTreatments()
}

export async function getAllTreatmentAddons(): Promise<TreatmentAddon[]> {
  return getTreatmentAddons()
}

// Find client by email, phone, or membership number
export async function findClient(identifier: string): Promise<Client | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("client_profiles")
      .select("*")
      .or(`email.eq.${identifier},phone.eq.${identifier},membership_number.eq.${identifier},qr_code.eq.${identifier}`)
      .eq("is_active", true)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in findClient:", error)
    throw error
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: {
  client_id: string
  location_id: string
  treatment_interests: string[]
  health_conditions?: string
  allergies?: string
  medications?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  marketing_consent: boolean
  referral_source?: string
  notes?: string
}): Promise<FirstVisitForm> {
  try {
    const newForm = {
      ...formData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin.from("first_visit_forms").insert([newForm]).select().single()

    if (error) {
      console.error("Error creating first visit form:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in createFirstVisitForm:", error)
    throw error
  }
}

// Create location-specific first visit form
export async function createLocationFirstVisitForm(
  locationId: string,
  formData: {
    client_id: string
    treatment_interests: string[]
    health_conditions?: string
    allergies?: string
    medications?: string
    emergency_contact_name?: string
    emergency_contact_phone?: string
    marketing_consent: boolean
    referral_source?: string
    notes?: string
  },
): Promise<FirstVisitForm> {
  try {
    const locationFormData = {
      ...formData,
      location_id: locationId,
    }

    return await createFirstVisitForm(locationFormData)
  } catch (error) {
    console.error("Error in createLocationFirstVisitForm:", error)
    throw error
  }
}

// Track form analytics
export async function trackFormAnalytics(analyticsData: {
  form_type: string
  location_id?: string
  completion_time: number
  abandoned_at_step?: string
  referral_source?: string
  device_type?: string
}): Promise<FormAnalytics> {
  try {
    const newAnalytics = {
      ...analyticsData,
      created_at: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin.from("form_analytics").insert([newAnalytics]).select().single()

    if (error) {
      console.error("Error tracking form analytics:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in trackFormAnalytics:", error)
    throw error
  }
}

// Get treatments by category
export async function getTreatmentsByCategory(categoryId: string): Promise<Treatment[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching treatments by category:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatmentsByCategory:", error)
    throw error
  }
}

// Get treatment by ID
export async function getTreatmentById(treatmentId: string): Promise<Treatment | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("id", treatmentId)
      .eq("is_active", true)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      console.error("Error fetching treatment by ID:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in getTreatmentById:", error)
    throw error
  }
}

// Update client visit count
export async function updateClientVisitCount(clientId: string): Promise<void> {
  try {
    const { error } = await supabaseAdmin
      .from("client_profiles")
      .update({
        total_visits: supabaseAdmin.raw("total_visits + 1"),
        last_visit: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", clientId)

    if (error) {
      console.error("Error updating client visit count:", error)
      throw new Error(error.message)
    }
  } catch (error) {
    console.error("Error in updateClientVisitCount:", error)
    throw error
  }
}

// Get client visit history
export async function getClientVisitHistory(clientId: string): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("appointments")
      .select(`
        *,
        treatment:treatments(name),
        location:locations(name)
      `)
      .eq("client_id", clientId)
      .order("appointment_date", { ascending: false })

    if (error) {
      console.error("Error fetching client visit history:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientVisitHistory:", error)
    throw error
  }
}
