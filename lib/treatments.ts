import { supabase, createClient } from "./supabase"

// Use existing interfaces from the project
export interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_categories: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  consent_required: boolean | null
  consent_text: string | null
  // Joined data
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
  addons?: TreatmentAddon[]
}

export interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  consent_required: boolean | null
  consent_text: string | null
  // Joined data
  treatment?: {
    id: string
    name: string
  }
}

export interface TreatmentCategory {
  id: string
  name: string
  description: string | null
  is_active: boolean
  display_order: number | null
  created_at: string
  updated_at: string
  color: string | null
  icon: string | null
}

export interface CreateTreatmentData {
  name: string
  description?: string | null
  duration: number
  base_price: number
  treatment_categories?: string | null
  consent_required?: boolean
  consent_text?: string | null
}

export interface UpdateTreatmentData {
  name?: string
  description?: string | null
  duration?: number
  base_price?: number
  treatment_categories?: string | null
  is_active?: boolean
  consent_required?: boolean
  consent_text?: string | null
}

export interface TreatmentFilters {
  isActive?: boolean
  categoryId?: string
  locationId?: string
  searchTerm?: string
  priceRange?: {
    min: number
    max: number
  }
  durationRange?: {
    min: number
    max: number
  }
}

export interface TreatmentAddonFilters {
  isActive?: boolean
  treatmentId?: string
  searchTerm?: string
}

// Utility function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Utility function to handle Supabase errors
function handleSupabaseError(error: any, operation: string): string {
  console.error(`Error in ${operation}:`, error)

  if (error.code === 'PGRST116') {
    return 'Record not found'
  }

  if (error.code === '23505') {
    return 'A record with this information already exists'
  }

  if (error.code === '23503') {
    return 'Cannot delete this record as it is referenced by other data'
  }

  return error.message || `Failed to ${operation}`
}

export interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  date_of_birth: string
  emergency_contact_name: string
  emergency_contact_phone: string
  created_at: string
  is_active: boolean
}

export interface CreateClientData {
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  emergencyContact: string
  emergencyPhone: string
}

export interface FirstVisitFormData {
  clientInfo: CreateClientData
  medicalHistory: {
    allergies: string
    medications: string
    skinConditions: string
    previousTreatments: string
    pregnantOrNursing: string
    otherConditions: string
  }
  consent: {
    treatmentConsent: boolean
    photoConsent: boolean
    privacyConsent: boolean
    marketingConsent: boolean
  }
  selectedTreatments: string[]
  selectedAddons: string[]
  totalAmount: number
}

export interface LocationFirstVisitFormData {
  locationId: string
  locationSlug: string
  selectedTreatments: string[]
  selectedAddons: string[]
  clientInfo: {
    firstName: string
    lastName: string
    email: string
    phone: string
    dateOfBirth: string
    emergencyContact: string
    emergencyPhone: string
  }
  medicalHistory: {
    allergies: string
    medications: string
    skinConditions: string
    previousTreatments: string
    pregnantOrNursing: string
    otherConditions: string
  }
  consent: {
    treatmentConsent: boolean
    photoConsent: boolean
    privacyConsent: boolean
    marketingConsent: boolean
  }
  totalAmount: number
  timeToComplete: number
  startedAt: string
}

export interface FormAnalyticsData {
  locationId: string
  locationSlug: string
  treatmentId?: string
  addonId?: string
  actionType: "selected" | "deselected" | "viewed"
  basePrice?: number
  adjustedPrice?: number
  formId?: string
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Get all treatments with optional filters and their associated addons
export async function getTreatments(filters: TreatmentFilters = {}): Promise<Treatment[]> {
  try {
    console.log("🔄 getTreatments called with filters:", filters)

    // Build the query with proper joins
    let query = supabase.from("treatments").select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        is_active,
        created_at,
        updated_at,
        category:treatment_categories!treatment_categories(
          id,
          name,
          color,
          icon
        )
      `)

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    if (filters.categoryId) {
      query = query.eq("treatment_categories", filters.categoryId)
    }

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching treatments:", error)
      throw new Error(`Failed to fetch treatments: ${error.message}`)
    }

    console.log("✅ Raw treatments data:", data?.length || 0, "items")

    if (!data || data.length === 0) {
      console.log("⚠️ No treatments found")
      return []
    }

    // Get associated addons for each treatment (non-blocking)
    const treatmentsWithAddons = await Promise.all(
      data.map(async (treatment) => {
        try {
          const addons = await getTreatmentAddons({ treatmentId: treatment.id, isActive: true })
          return {
            ...treatment,
            addons,
          }
        } catch (addonError) {
          console.warn(`⚠️ Error loading addons for treatment ${treatment.name}:`, addonError)
          return {
            ...treatment,
            addons: [],
          }
        }
      }),
    )

    console.log("✅ Treatments with addons loaded:", treatmentsWithAddons.length)
    return treatmentsWithAddons
  } catch (error) {
    console.error("❌ Error in getTreatments:", error)
    throw error
  }
}

// Get treatment by ID with associated addons
export async function getTreatmentById(id: string): Promise<Treatment | null> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid treatment ID format")
    }

    const { data, error } = await supabase
      .from("treatments")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        is_active,
        created_at,
        updated_at,
        category:treatment_categories!treatment_categories(
          id,
          name,
          color,
          icon
        )
      `)
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching treatment:", error)
      throw error
    }

    // Get associated addons
    const addons = await getTreatmentAddons({ treatmentId: id, isActive: true })

    return {
      ...data,
      addons,
    }
  } catch (error) {
    console.error("Error in getTreatmentById:", error)
    throw error
  }
}

// Create new treatment
export async function createTreatment(treatmentData: CreateTreatmentData): Promise<Treatment> {
  try {
    // Validate required fields
    if (!treatmentData.name || treatmentData.name.trim().length === 0) {
      throw new Error("Treatment name is required")
    }

    if (!treatmentData.duration || treatmentData.duration <= 0) {
      throw new Error("Treatment duration must be greater than 0")
    }

    if (treatmentData.base_price === undefined || treatmentData.base_price < 0) {
      throw new Error("Treatment price must be 0 or greater")
    }

    const { data, error } = await supabase
      .from("treatments")
      .insert({
        name: treatmentData.name.trim(),
        description: treatmentData.description?.trim() || null,
        duration: treatmentData.duration,
        base_price: treatmentData.base_price,
        treatment_categories: treatmentData.treatment_categories || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        is_active,
        created_at,
        updated_at,
        category:treatment_categories!treatment_categories(
          id,
          name,
          color,
          icon
        )
      `)
      .single()

    if (error) {
      console.error("Error creating treatment:", error)
      throw new Error(`Failed to create treatment: ${error.message}`)
    }

    return {
      ...data,
      addons: [],
    }
  } catch (error) {
    console.error("Error in createTreatment:", error)
    throw error
  }
}

// Update treatment
export async function updateTreatment(id: string, updates: UpdateTreatmentData): Promise<Treatment> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid treatment ID format")
    }

    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Treatment name cannot be empty")
    }

    if (updates.duration !== undefined && updates.duration <= 0) {
      throw new Error("Treatment duration must be greater than 0")
    }

    if (updates.base_price !== undefined && updates.base_price < 0) {
      throw new Error("Treatment price must be 0 or greater")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.base_price !== undefined) updateData.base_price = updates.base_price
    if (updates.treatment_categories !== undefined)
      updateData.treatment_categories = updates.treatment_categories || null
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("treatments")
      .update(updateData)
      .eq("id", id)
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        is_active,
        created_at,
        updated_at,
        category:treatment_categories!treatment_categories(
          id,
          name,
          color,
          icon
        )
      `)
      .single()

    if (error) {
      console.error("Error updating treatment:", error)
      throw new Error(`Failed to update treatment: ${error.message}`)
    }

    // Get associated addons
    const addons = await getTreatmentAddons({ treatmentId: id, isActive: true })

    return {
      ...data,
      addons,
    }
  } catch (error) {
    console.error("Error in updateTreatment:", error)
    throw error
  }
}

// Delete treatment (soft delete)
export async function deleteTreatment(id: string): Promise<void> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid treatment ID format")
    }

    const { error } = await supabase
      .from("treatments")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting treatment:", error)
      throw new Error(`Failed to delete treatment: ${error.message}`)
    }
  } catch (error) {
    console.error("Error in deleteTreatment:", error)
    throw error
  }
}

// Get all treatment add-ons with optional filters - FIXED VERSION
export async function getTreatmentAddons(filters: TreatmentFilters = {}): Promise<TreatmentAddon[]> {
  try {
    console.log("🔄 getTreatmentAddons called with filters:", filters)

    // Simple query to get all addons first
    let query = supabase.from("treatment_addons").select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_id,
        is_active,
        created_at,
        updated_at
      `)

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    if (filters.treatmentId) {
      if (!isValidUUID(filters.treatmentId)) {
        throw new Error("Invalid treatment ID format")
      }
      query = query.eq("treatment_id", filters.treatmentId)
    }

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching treatment addons:", error)
      throw new Error(`Failed to fetch treatment addons: ${error.message}`)
    }

    console.log("✅ Treatment addons fetched:", data?.length || 0, "items")

    if (!data || data.length === 0) {
      return []
    }

    // Add treatment information separately for each addon
    const addonsWithTreatments = await Promise.all(
      data.map(async (addon) => {
        try {
          if (addon.treatment_id && isValidUUID(addon.treatment_id)) {
            const { data: treatment } = await supabase
              .from("treatments")
              .select("id, name")
              .eq("id", addon.treatment_id)
              .single()

            return {
              ...addon,
              treatment: treatment || undefined,
            }
          }
          return addon
        } catch (treatmentError) {
          console.warn(`⚠️ Error loading treatment for addon ${addon.name}:`, treatmentError)
          return addon
        }
      }),
    )

    return addonsWithTreatments
  } catch (error) {
    console.error("❌ Error in getTreatmentAddons:", error)
    throw error
  }
}

// Get treatment addon by ID
export async function getTreatmentAddonById(id: string): Promise<TreatmentAddon | null> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid addon ID format")
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_id,
        is_active,
        created_at,
        updated_at
      `)
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching treatment addon:", error)
      throw error
    }

    // Try to add treatment information
    if (data.treatment_id && isValidUUID(data.treatment_id)) {
      try {
        const { data: treatment } = await supabase
          .from("treatments")
          .select("id, name")
          .eq("id", data.treatment_id)
          .single()

        return {
          ...data,
          treatment: treatment || undefined,
        }
      } catch (treatmentError) {
        console.warn(`⚠️ Error loading treatment for addon ${data.name}:`, treatmentError)
      }
    }

    return data
  } catch (error) {
    console.error("Error in getTreatmentAddonById:", error)
    throw error
  }
}

// Create new treatment addon
export async function createTreatmentAddon(addonData: CreateAddonData): Promise<TreatmentAddon> {
  try {
    // Validate required fields
    if (!addonData.name || addonData.name.trim().length === 0) {
      throw new Error("Add-on name is required")
    }

    if (addonData.duration < 0) {
      throw new Error("Add-on duration must be 0 or greater")
    }

    if (addonData.base_price === undefined || addonData.base_price < 0) {
      throw new Error("Add-on price must be 0 or greater")
    }

    // Validate treatment_id if provided
    if (addonData.treatment_id && !isValidUUID(addonData.treatment_id)) {
      throw new Error("Invalid treatment ID format")
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .insert({
        name: addonData.name.trim(),
        description: addonData.description?.trim() || null,
        duration: addonData.duration,
        base_price: addonData.base_price,
        treatment_id: addonData.treatment_id || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_id,
        is_active,
        created_at,
        updated_at
      `)
      .single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw new Error(`Failed to create treatment addon: ${error.message}`)
    }

    // Add treatment information if available
    if (data.treatment_id && isValidUUID(data.treatment_id)) {
      try {
        const { data: treatment } = await supabase
          .from("treatments")
          .select("id, name")
          .eq("id", data.treatment_id)
          .single()

        return {
          ...data,
          treatment: treatment || undefined,
        }
      } catch (treatmentError) {
        console.warn(`⚠️ Error loading treatment for new addon:`, treatmentError)
      }
    }

    return data
  } catch (error) {
    console.error("Error in createTreatmentAddon:", error)
    throw error
  }
}

// Update treatment addon
export async function updateTreatmentAddon(id: string, updates: UpdateAddonData): Promise<TreatmentAddon> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid addon ID format")
    }

    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Add-on name cannot be empty")
    }

    if (updates.duration !== undefined && updates.duration < 0) {
      throw new Error("Add-on duration must be 0 or greater")
    }

    if (updates.base_price !== undefined && updates.base_price < 0) {
      throw new Error("Add-on price must be 0 or greater")
    }

    if (updates.treatment_id && !isValidUUID(updates.treatment_id)) {
      throw new Error("Invalid treatment ID format")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.base_price !== undefined) updateData.base_price = updates.base_price
    if (updates.treatment_id !== undefined) updateData.treatment_id = updates.treatment_id || null
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("treatment_addons")
      .update(updateData)
      .eq("id", id)
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_id,
        is_active,
        created_at,
        updated_at
      `)
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw new Error(`Failed to update treatment addon: ${error.message}`)
    }

    // Add treatment information if available
    if (data.treatment_id && isValidUUID(data.treatment_id)) {
      try {
        const { data: treatment } = await supabase
          .from("treatments")
          .select("id, name")
          .eq("id", data.treatment_id)
          .single()

        return {
          ...data,
          treatment: treatment || undefined,
        }
      } catch (treatmentError) {
        console.warn(`⚠️ Error loading treatment for updated addon:`, treatmentError)
      }
    }

    return data
  } catch (error) {
    console.error("Error in updateTreatmentAddon:", error)
    throw error
  }
}

// Delete treatment addon (soft delete)
export async function deleteTreatmentAddon(id: string): Promise<void> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid addon ID format")
    }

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
  } catch (error) {
    console.error("Error in deleteTreatmentAddon:", error)
    throw error
  }
}

// Associate addon with treatment - FIXED VERSION
export async function associateAddonWithTreatment(treatmentId: string, addonId: string): Promise<void> {
  try {
    console.log("🔄 associateAddonWithTreatment called with:", { treatmentId, addonId })

    // Validate UUID formats
    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }
    if (!isValidUUID(addonId)) {
      throw new Error("Invalid addon ID format")
    }

    // Check if association table exists, if not, use direct relationship
    const { data: existingAssociation, error: checkError } = await supabase
      .from("treatment_addon_associations")
      .select("id")
      .eq("treatment_id", treatmentId)
      .eq("addon_id", addonId)
      .maybeSingle()

    if (checkError && checkError.code !== "42P01") {
      // 42P01 = table doesn't exist
      console.error("Error checking existing association:", checkError)
      throw new Error(`Failed to check existing association: ${checkError.message}`)
    }

    if (checkError && checkError.code === "42P01") {
      // Table doesn't exist, use direct relationship by updating the addon
      console.log("Association table doesn't exist, using direct relationship")
      const { error: updateError } = await supabase
        .from("treatment_addons")
        .update({
          treatment_id: treatmentId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", addonId)

      if (updateError) {
        console.error("Error updating addon treatment relationship:", updateError)
        throw new Error(`Failed to associate addon with treatment: ${updateError.message}`)
      }
    } else {
      // Association table exists, use it
      const { error } = await supabase.from("treatment_addon_associations").upsert({
        treatment_id: treatmentId,
        addon_id: addonId,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error("Error associating addon with treatment:", error)
        throw new Error(`Failed to associate addon with treatment: ${error.message}`)
      }
    }

    console.log("✅ Successfully associated addon with treatment")
  } catch (error) {
    console.error("Error in associateAddonWithTreatment:", error)
    throw error
  }
}

// Remove addon association from treatment - FIXED VERSION
export async function removeAddonFromTreatment(treatmentId: string, addonId: string): Promise<void> {
  try {
    console.log("🔄 removeAddonFromTreatment called with:", { treatmentId, addonId })

    // Validate UUID formats
    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }
    if (!isValidUUID(addonId)) {
      throw new Error("Invalid addon ID format")
    }

    // Check if association table exists
    const { error: checkError } = await supabase.from("treatment_addon_associations").select("id").limit(1)

    if (checkError && checkError.code === "42P01") {
      // Table doesn't exist, use direct relationship by clearing the addon's treatment_id
      console.log("Association table doesn't exist, using direct relationship")
      const { error: updateError } = await supabase
        .from("treatment_addons")
        .update({
          treatment_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", addonId)
        .eq("treatment_id", treatmentId)

      if (updateError) {
        console.error("Error removing addon treatment relationship:", updateError)
        throw new Error(`Failed to remove addon from treatment: ${updateError.message}`)
      }
    } else {
      // Association table exists, use it
      const { error } = await supabase
        .from("treatment_addon_associations")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("treatment_id", treatmentId)
        .eq("addon_id", addonId)

      if (error) {
        console.error("Error removing addon from treatment:", error)
        throw new Error(`Failed to remove addon from treatment: ${error.message}`)
      }
    }

    console.log("✅ Successfully removed addon from treatment")
  } catch (error) {
    console.error("Error in removeAddonFromTreatment:", error)
    throw error
  }
}

// Get available addons for a treatment (not yet associated) - FIXED VERSION
export async function getAvailableAddonsForTreatment(treatmentId: string): Promise<TreatmentAddon[]> {
  try {
    console.log("🔄 getAvailableAddonsForTreatment called for treatment:", treatmentId)

    if (!isValidUUID(treatmentId)) {
      throw new Error("Invalid treatment ID format")
    }

    // Check if association table exists
    const { error: checkError } = await supabase.from("treatment_addon_associations").select("id").limit(1)

    let associatedAddonIds: string[] = []

    if (checkError && checkError.code === "42P01") {
      // Table doesn't exist, get addons directly associated via treatment_id
      console.log("Association table doesn't exist, using direct relationships")
      const { data: directAssociations } = await supabase
        .from("treatment_addons")
        .select("id")
        .eq("treatment_id", treatmentId)
        .eq("is_active", true)

      associatedAddonIds = directAssociations?.map((item) => item.id) || []
    } else {
      // Association table exists, use it
      const { data: associatedAddons, error: associationError } = await supabase
        .from("treatment_addon_associations")
        .select("addon_id")
        .eq("treatment_id", treatmentId)
        .eq("is_active", true)

      if (associationError) {
        console.error("Error fetching associated addons:", associationError)
        throw new Error(`Failed to fetch associated addons: ${associationError.message}`)
      }

      associatedAddonIds = associatedAddons?.map((item) => item.addon_id) || []
    }

    console.log("📋 Associated addon IDs:", associatedAddonIds)

    // Build query to get all addons that are NOT in the associated list
    let query = supabase
      .from("treatment_addons")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_id,
        is_active,
        created_at,
        updated_at
      `)
      .eq("is_active", true)

    // If there are associated addons, exclude them
    if (associatedAddonIds.length > 0) {
      query = query.not("id", "in", associatedAddonIds)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("Error fetching available addons:", error)
      throw new Error(`Failed to fetch available addons: ${error.message}`)
    }

    console.log("✅ Available addons fetched:", data?.length || 0, "items")
    return data || []
  } catch (error) {
    console.error("Error in getAvailableAddonsForTreatment:", error)
    throw error
  }
}

// Search treatments and addons
export async function searchTreatmentsAndAddons(query: string): Promise<{
  treatments: Treatment[]
  addons: TreatmentAddon[]
}> {
  try {
    const [treatmentsResult, addonsResult] = await Promise.all([
      getTreatments({ search: query, isActive: true }),
      getTreatmentAddons({ search: query, isActive: true }),
    ])

    return {
      treatments: treatmentsResult,
      addons: addonsResult,
    }
  } catch (error) {
    console.error("Error in searchTreatmentsAndAddons:", error)
    throw error
  }
}

// Get treatments by category
export async function getTreatmentsByCategory(categoryId: string): Promise<{
  treatments: Treatment[]
  addons: TreatmentAddon[]
}> {
  try {
    if (!isValidUUID(categoryId)) {
      throw new Error("Invalid category ID format")
    }

    const [treatments, addons] = await Promise.all([
      getTreatments({ categoryId, isActive: true }),
      getTreatmentAddons({ isActive: true }),
    ])

    return { treatments, addons }
  } catch (error) {
    console.error("Error in getTreatmentsByCategory:", error)
    throw error
  }
}

// Find client by email
export async function findClient(email: string): Promise<{
  success: boolean
  client?: Client
  error?: string
}> {
  try {
    const { data: client, error } = await supabase
      .from("clients")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("is_active", true)
      .single()

    if (error && error.code !== "PGRST116") {
      return { success: false, error: error.message }
    }

    return { success: true, client: client || undefined }
  } catch (error) {
    console.error("Error finding client:", error)
    return { success: false, error: "Failed to find client" }
  }
}

// Create a new client
export async function createClient(clientData: CreateClientData): Promise<{
  success: boolean
  client?: Client
  error?: string
}> {
  try {
    const { data: client, error } = await supabase
      .from("clients")
      .insert({
        first_name: clientData.firstName,
        last_name: clientData.lastName,
        email: clientData.email.toLowerCase(),
        phone: clientData.phone,
        date_of_birth: clientData.dateOfBirth,
        emergency_contact_name: clientData.emergencyContact,
        emergency_contact_phone: clientData.emergencyPhone,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, client }
  } catch (error) {
    console.error("Error creating client:", error)
    return { success: false, error: "Failed to create client" }
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: FirstVisitFormData): Promise<{
  success: boolean
  formId?: string
  clientId?: string
  error?: string
}> {
  try {
    const { client: existingClient } = await findClient(formData.clientInfo.email)

    let clientId: string

    if (existingClient) {
      clientId = existingClient.id
    } else {
      const { client: newClient, error: clientError } = await createClient(formData.clientInfo)
      if (clientError || !newClient) {
        return { success: false, error: clientError || "Failed to create client" }
      }
      clientId = newClient.id
    }

    const { data: form, error: formError } = await supabase
      .from("first_visit_forms")
      .insert({
        client_id: clientId,
        client_first_name: formData.clientInfo.firstName,
        client_last_name: formData.clientInfo.lastName,
        client_email: formData.clientInfo.email,
        client_phone: formData.clientInfo.phone,
        client_date_of_birth: formData.clientInfo.dateOfBirth,
        emergency_contact_name: formData.clientInfo.emergencyContact,
        emergency_contact_phone: formData.clientInfo.emergencyPhone,
        allergies: formData.medicalHistory.allergies,
        current_medications: formData.medicalHistory.medications,
        skin_conditions: formData.medicalHistory.skinConditions,
        previous_treatments: formData.medicalHistory.previousTreatments,
        pregnant_or_nursing: formData.medicalHistory.pregnantOrNursing,
        other_medical_conditions: formData.medicalHistory.otherConditions,
        treatment_consent: formData.consent.treatmentConsent,
        photo_consent: formData.consent.photoConsent,
        privacy_consent: formData.consent.photoConsent,
        marketing_consent: formData.consent.marketingConsent,
        selected_treatments: formData.selectedTreatments,
        selected_addons: formData.selectedAddons,
        total_amount: formData.totalAmount,
        status: "completed",
      })
      .select()
      .single()

    if (formError) {
      return { success: false, error: formError.message }
    }

    return { success: true, formId: form.id, clientId }
  } catch (error) {
    console.error("Error creating first visit form:", error)
    return { success: false, error: "Failed to create form" }
  }
}

// Create location-specific first visit form
export async function createLocationFirstVisitForm(formData: LocationFirstVisitFormData): Promise<{
  success: boolean
  formId?: string
  clientId?: string
  error?: string
}> {
  try {
    const { client: existingClient } = await findClient(formData.clientInfo.email)

    let clientId: string

    if (existingClient) {
      clientId = existingClient.id
    } else {
      const { client: newClient, error: clientError } = await createClient(formData.clientInfo)
      if (clientError || !newClient) {
        return { success: false, error: clientError || "Failed to create client" }
      }
      clientId = newClient.id
    }

    const { data: form, error: formError } = await supabase
      .from("first_visit_forms")
      .insert({
        client_id: clientId,
        location_id: formData.locationId,
        client_first_name: formData.clientInfo.firstName,
        client_last_name: formData.clientInfo.lastName,
        client_email: formData.clientInfo.email,
        client_phone: formData.clientInfo.phone,
        client_date_of_birth: formData.clientInfo.dateOfBirth,
        emergency_contact_name: formData.clientInfo.emergencyContact,
        emergency_contact_phone: formData.clientInfo.emergencyPhone,
        allergies: formData.medicalHistory.allergies,
        current_medications: formData.medicalHistory.medications,
        skin_conditions: formData.medicalHistory.skinConditions,
        previous_treatments: formData.medicalHistory.previousTreatments,
        pregnant_or_nursing: formData.medicalHistory.pregnantOrNursing,
        other_medical_conditions: formData.medicalHistory.otherConditions,
        treatment_consent: formData.consent.treatmentConsent,
        photo_consent: formData.consent.photoConsent,
        privacy_consent: formData.consent.privacyConsent,
        marketing_consent: formData.consent.marketingConsent,
        selected_treatments: formData.selectedTreatments,
        selected_addons: formData.selectedAddons,
        total_amount: formData.totalAmount,
        time_to_complete: formData.timeToComplete,
        started_at: formData.startedAt,
        status: "completed",
      })
      .select()
      .single()

    if (formError) {
      return { success: false, error: formError.message }
    }

    return { success: true, formId: form.id, clientId }
  } catch (error) {
    console.error("Error creating location first visit form:", error)
    return { success: false, error: "Failed to create form" }
  }
}

// Track form analytics
export async function trackFormAnalytics(analyticsData: FormAnalyticsData): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const { error } = await supabase.from("form_analytics").insert({
      location_id: analyticsData.locationId,
      location_slug: analyticsData.locationSlug,
      treatment_id: analyticsData.treatmentId || null,
      addon_id: analyticsData.addonId || null,
      action_type: analyticsData.actionType,
      base_price: analyticsData.basePrice || null,
      adjusted_price: analyticsData.adjustedPrice || null,
      form_id: analyticsData.formId || null,
      created_at: new Date().toISOString(),
    })

    if (error) {
      console.error("Error tracking form analytics:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Error in trackFormAnalytics:", error)
    return { success: false, error: "Failed to track analytics" }
  }
}

// Legacy compatibility functions for backward compatibility
export async function getAllTreatmentsLegacy(): Promise<{
  success: boolean
  treatments?: Treatment[]
  error?: string
}> {
  try {
    const treatments = await getTreatments({ isActive: true })
    return { success: true, treatments }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch treatments" }
  }
}

export async function getAllTreatmentAddonsLegacy(): Promise<{
  success: boolean
  addons?: TreatmentAddon[]
  error?: string
}> {
  try {
    const addons = await getTreatmentAddons({ isActive: true })
    return { success: true, addons }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch addons" }
  }
}

export async function getTreatmentCategoriesLegacy(): Promise<{
  success: boolean
  categories?: any[]
  error?: string
}> {
  try {
    const { data: categories, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, categories }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to fetch categories" }
  }
}

// Aliases for backward compatibility
export const getAllTreatments = getAllTreatmentsLegacy
export const getAllTreatmentAddons = getAllTreatmentAddonsLegacy
export const getTreatmentCategories = getTreatmentCategoriesLegacy
