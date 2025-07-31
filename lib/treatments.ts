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

export interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration: number
  treatment_categories?: string
  consent_required: boolean
  consent_text?: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
  location_settings?: Array<{
    id: string
    location_id: string
    treatment_id: string
    is_available: boolean
    price?: number
    duration?: number
  }>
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
  return supabaseAdmin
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
    console.log("🔄 Fetching treatments...")

    // First get basic treatments data
    const { data: treatments, error: treatmentsError } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (treatmentsError) {
      console.error("❌ Error fetching treatments:", treatmentsError)
      throw new Error(treatmentsError.message)
    }

    if (!treatments || treatments.length === 0) {
      console.log("ℹ️ No treatments found")
      return []
    }

    console.log(`✅ Fetched ${treatments.length} treatments`)

    // Try to get categories separately if they exist
    let categories: any[] = []
    try {
      const categoryIds = treatments
        .filter((t) => t.treatment_categories)
        .map((t) => t.treatment_categories)
        .filter(Boolean)

      if (categoryIds.length > 0) {
        const { data: categoriesData, error: categoriesError } = await supabaseAdmin
          .from("treatment_categories")
          .select("*")
          .in("id", categoryIds)

        if (!categoriesError && categoriesData) {
          categories = categoriesData
          console.log(`✅ Fetched ${categories.length} categories`)
        }
      }
    } catch (err) {
      console.log("ℹ️ Categories table doesn't exist or error fetching categories:", err)
    }

    // Try to get location settings separately if they exist
    let locationSettings: any[] = []
    try {
      const treatmentIds = treatments.map((t) => t.id)
      const { data: settingsData, error: settingsError } = await supabaseAdmin
        .from("treatment_location_settings")
        .select("*")
        .in("treatment_id", treatmentIds)

      if (!settingsError && settingsData) {
        locationSettings = settingsData
        console.log(`✅ Fetched ${locationSettings.length} location settings`)
      }
    } catch (err) {
      console.log("ℹ️ Location settings table doesn't exist or error fetching settings:", err)
    }

    // Combine the data manually
    const enrichedTreatments = treatments.map((treatment) => ({
      ...treatment,
      category: categories.find((c) => c.id === treatment.treatment_categories),
      location_settings: locationSettings.filter((ls) => ls.treatment_id === treatment.id),
    }))

    return enrichedTreatments
  } catch (error) {
    console.error("❌ Error in getTreatments:", error)
    throw error
  }
}

// REQUIRED EXPORT: Create new treatment
export async function createTreatment(treatmentData: any): Promise<Treatment> {
  try {
    console.log("🔄 Creating treatment:", treatmentData.name)
    console.log("🔄 Treatment data:", treatmentData)

    // Create the main treatment
    const { data: treatment, error: treatmentError } = await supabaseAdmin
      .from("treatments")
      .insert([
        {
          name: treatmentData.name,
          description: treatmentData.description,
          base_price: treatmentData.base_price,
          duration: treatmentData.duration,
          treatment_categories: treatmentData.treatment_categories,
          consent_required: treatmentData.consent_required || false,
          consent_text: treatmentData.consent_text,
          is_active: treatmentData.is_active !== false,
        },
      ])
      .select()
      .single()

    if (treatmentError) {
      console.error("❌ Error creating treatment:", treatmentError)
      throw new Error(treatmentError.message)
    }

    console.log("✅ Treatment created:", treatment)

    // Add location settings if provided
    if (treatmentData.location_settings && treatmentData.location_settings.length > 0) {
      console.log("🔄 Adding location settings:", treatmentData.location_settings)

      const locationSettings = treatmentData.location_settings.map((setting: any) => ({
        treatment_id: treatment.id,
        location_id: setting.location_id,
        is_available: setting.is_available !== false,
        price: setting.price || null,
        duration: setting.duration_minutes || null,
      }))

      console.log("🔄 Processed location settings:", locationSettings)

      try {
        const { error: locationError } = await supabaseAdmin
          .from("treatment_location_settings")
          .insert(locationSettings)

        if (locationError) {
          console.error("❌ Error adding location settings:", locationError)
          // Don't throw here, treatment was created successfully
        } else {
          console.log("✅ Location settings added")
        }
      } catch (err) {
        console.log("ℹ️ Location settings table doesn't exist, skipping")
      }
    }

    console.log("✅ Treatment created successfully")
    return treatment
  } catch (error) {
    console.error("❌ Error in createTreatment:", error)
    throw error
  }
}

// REQUIRED EXPORT: Update treatment
export async function updateTreatment(treatmentId: string, updates: any): Promise<Treatment> {
  try {
    console.log(`🔄 Updating treatment: ${treatmentId}`)
    console.log("🔄 Update data:", updates)

    // Update the main treatment
    const { data: treatment, error: treatmentError } = await supabaseAdmin
      .from("treatments")
      .update({
        name: updates.name,
        description: updates.description,
        base_price: updates.base_price,
        duration: updates.duration,
        treatment_categories: updates.treatment_categories,
        consent_required: updates.consent_required || false,
        consent_text: updates.consent_text,
        is_active: updates.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", treatmentId)
      .select()
      .single()

    if (treatmentError) {
      console.error("❌ Error updating treatment:", treatmentError)
      throw new Error(treatmentError.message)
    }

    console.log("✅ Treatment updated:", treatment)

    // Update location settings if provided
    if (updates.location_settings !== undefined) {
      console.log("🔄 Updating location settings:", updates.location_settings)

      try {
        // Delete existing location settings
        const { error: deleteError } = await supabaseAdmin
          .from("treatment_location_settings")
          .delete()
          .eq("treatment_id", treatmentId)

        if (deleteError) {
          console.error("❌ Error deleting existing location settings:", deleteError)
        } else {
          console.log("✅ Existing location settings deleted")
        }

        // Add new location settings if any
        if (updates.location_settings && updates.location_settings.length > 0) {
          const locationSettings = updates.location_settings.map((setting: any) => ({
            treatment_id: treatmentId,
            location_id: setting.location_id,
            is_available: setting.is_available !== false,
            price: setting.price || null,
            duration: setting.duration_minutes || null,
          }))

          console.log("🔄 Inserting new location settings:", locationSettings)

          const { error: locationError } = await supabaseAdmin
            .from("treatment_location_settings")
            .insert(locationSettings)

          if (locationError) {
            console.error("❌ Error updating location settings:", locationError)
          } else {
            console.log("✅ Location settings updated")
          }
        }
      } catch (err) {
        console.log("ℹ️ Location settings table doesn't exist, skipping")
      }
    }

    console.log("✅ Treatment updated successfully")
    return treatment
  } catch (error) {
    console.error("❌ Error in updateTreatment:", error)
    throw error
  }
}

// REQUIRED EXPORT: Delete treatment
export async function deleteTreatment(treatmentId: string): Promise<boolean> {
  try {
    console.log(`🔄 Deleting treatment: ${treatmentId}`)

    // Soft delete the treatment
    const { error } = await supabaseAdmin
      .from("treatments")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", treatmentId)

    if (error) {
      console.error("❌ Error deleting treatment:", error)
      throw new Error(error.message)
    }

    console.log("✅ Treatment deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deleteTreatment:", error)
    throw error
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
