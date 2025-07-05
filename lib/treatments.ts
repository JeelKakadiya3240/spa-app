import { supabase } from "./supabase"

export interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  price: number
  treatment_categories: string | null
  location_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  // Joined data
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  duration: number
  price: number
  treatment_categories: string | null
  location_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  // Joined data
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface CreateTreatmentData {
  name: string
  description?: string
  duration: number
  price: number
  treatment_categories?: string
  location_id?: string
}

export interface UpdateTreatmentData {
  name?: string
  description?: string
  duration?: number
  price?: number
  treatment_categories?: string
  location_id?: string
  is_active?: boolean
}

export interface CreateAddonData {
  name: string
  description?: string
  duration: number
  price: number
  treatment_categories?: string
  location_id?: string
}

export interface UpdateAddonData {
  name?: string
  description?: string
  duration?: number
  price?: number
  treatment_categories?: string
  location_id?: string
  is_active?: boolean
}

export interface TreatmentFilters {
  categoryId?: string
  locationId?: string
  isActive?: boolean
  search?: string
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

// Get all treatments with optional filters
export async function getTreatments(filters: TreatmentFilters = {}): Promise<Treatment[]> {
  try {
    let query = supabase.from("treatments").select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    if (filters.categoryId) {
      query = query.eq("treatment_categories", filters.categoryId)
    }

    if (filters.locationId) {
      if (filters.locationId === "global") {
        query = query.is("location_id", null)
      } else {
        query = query.eq("location_id", filters.locationId)
      }
    }

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatments:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatments:", error)
    throw error
  }
}

// Get treatment by ID
export async function getTreatmentById(id: string): Promise<Treatment | null> {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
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

    return data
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

    if (treatmentData.price === undefined || treatmentData.price < 0) {
      throw new Error("Treatment price must be 0 or greater")
    }

    const { data, error } = await supabase
      .from("treatments")
      .insert({
        name: treatmentData.name.trim(),
        description: treatmentData.description?.trim() || null,
        duration: treatmentData.duration,
        price: treatmentData.price,
        treatment_categories: treatmentData.treatment_categories || null,
        location_id: treatmentData.location_id || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error creating treatment:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in createTreatment:", error)
    throw error
  }
}

// Update treatment
export async function updateTreatment(id: string, updates: UpdateTreatmentData): Promise<Treatment> {
  try {
    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Treatment name cannot be empty")
    }

    if (updates.duration !== undefined && updates.duration <= 0) {
      throw new Error("Treatment duration must be greater than 0")
    }

    if (updates.price !== undefined && updates.price < 0) {
      throw new Error("Treatment price must be 0 or greater")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.price !== undefined) updateData.price = updates.price
    if (updates.treatment_categories !== undefined)
      updateData.treatment_categories = updates.treatment_categories || null
    if (updates.location_id !== undefined) updateData.location_id = updates.location_id || null
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("treatments")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error updating treatment:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in updateTreatment:", error)
    throw error
  }
}

// Delete treatment (soft delete)
export async function deleteTreatment(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("treatments")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting treatment:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in deleteTreatment:", error)
    throw error
  }
}

// Get all treatment add-ons with optional filters
export async function getTreatmentAddons(filters: TreatmentFilters = {}): Promise<TreatmentAddon[]> {
  try {
    let query = supabase.from("treatment_addons").select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    if (filters.categoryId) {
      query = query.eq("treatment_categories", filters.categoryId)
    }

    if (filters.locationId) {
      if (filters.locationId === "global") {
        query = query.is("location_id", null)
      } else {
        query = query.eq("location_id", filters.locationId)
      }
    }

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatment addons:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatmentAddons:", error)
    throw error
  }
}

// Get treatment addon by ID
export async function getTreatmentAddonById(id: string): Promise<TreatmentAddon | null> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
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

    if (addonData.price === undefined || addonData.price < 0) {
      throw new Error("Add-on price must be 0 or greater")
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .insert({
        name: addonData.name.trim(),
        description: addonData.description?.trim() || null,
        duration: addonData.duration,
        price: addonData.price,
        treatment_categories: addonData.treatment_categories || null,
        location_id: addonData.location_id || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      throw error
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
    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Add-on name cannot be empty")
    }

    if (updates.duration !== undefined && updates.duration < 0) {
      throw new Error("Add-on duration must be 0 or greater")
    }

    if (updates.price !== undefined && updates.price < 0) {
      throw new Error("Add-on price must be 0 or greater")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.price !== undefined) updateData.price = updates.price
    if (updates.treatment_categories !== undefined)
      updateData.treatment_categories = updates.treatment_categories || null
    if (updates.location_id !== undefined) updateData.location_id = updates.location_id || null
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("treatment_addons")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        category:treatment_categories(id, name, color, icon),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      throw error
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
    const { error } = await supabase
      .from("treatment_addons")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting treatment addon:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in deleteTreatmentAddon:", error)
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
    const [treatments, addons] = await Promise.all([
      getTreatments({ categoryId, isActive: true }),
      getTreatmentAddons({ categoryId, isActive: true }),
    ])

    return { treatments, addons }
  } catch (error) {
    console.error("Error in getTreatmentsByCategory:", error)
    throw error
  }
}

// Get treatments by location
export async function getTreatmentsByLocation(locationId: string): Promise<{
  treatments: Treatment[]
  addons: TreatmentAddon[]
}> {
  try {
    const [treatments, addons] = await Promise.all([
      getTreatments({ locationId, isActive: true }),
      getTreatmentAddons({ locationId, isActive: true }),
    ])

    return { treatments, addons }
  } catch (error) {
    console.error("Error in getTreatmentsByLocation:", error)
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
        privacy_consent: formData.consent.privacyConsent,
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

// Create location first visit form
export async function createLocationFirstVisitForm(formData: LocationFirstVisitFormData): Promise<{
  success: boolean
  formId?: string
  error?: string
}> {
  try {
    let baseAmount = 0
    let locationAdjustments = 0

    for (const treatmentId of formData.selectedTreatments) {
      const { data: locationTreatment } = await supabase
        .from("location_treatments")
        .select(`
          price_adjustment,
          treatments:treatment_id (price)
        `)
        .eq("location_id", formData.locationId)
        .eq("treatment_id", treatmentId)
        .single()

      if (locationTreatment?.treatments) {
        const price = locationTreatment.treatments.price || 0
        baseAmount += price
        locationAdjustments += locationTreatment.price_adjustment || 0
      }
    }

    for (const addonId of formData.selectedAddons) {
      const { data: locationAddon } = await supabase
        .from("location_addons")
        .select(`
          price_adjustment,
          treatment_addons:addon_id (price)
        `)
        .eq("location_id", formData.locationId)
        .eq("addon_id", addonId)
        .single()

      if (locationAddon?.treatment_addons) {
        const price = locationAddon.treatment_addons.price || 0
        baseAmount += price
        locationAdjustments += locationAddon.price_adjustment || 0
      }
    }

    const { data: form, error: formError } = await supabase
      .from("first_visit_forms")
      .insert({
        location_id: formData.locationId,
        location_slug: formData.locationSlug,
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
        base_amount: baseAmount,
        location_adjustments: locationAdjustments,
        started_at: formData.startedAt,
        time_to_complete: formData.timeToComplete,
        status: "completed",
      })
      .select()
      .single()

    if (formError) {
      return { success: false, error: formError.message }
    }

    await trackFormAnalytics({
      locationId: formData.locationId,
      locationSlug: formData.locationSlug,
      actionType: "viewed",
      formId: form.id,
    })

    return { success: true, formId: form.id }
  } catch (error) {
    console.error("Error creating location first visit form:", error)
    return { success: false, error: "Failed to create form" }
  }
}

// Track form analytics
export async function trackFormAnalytics(data: FormAnalyticsData): Promise<{
  success: boolean
  error?: string
}> {
  try {
    await supabase.from("form_analytics").insert({
      form_id: data.formId || null,
      location_id: data.locationId,
      location_slug: data.locationSlug,
      treatment_id: data.treatmentId || null,
      addon_id: data.addonId || null,
      action_type: data.actionType,
      base_price: data.basePrice || null,
      adjusted_price: data.adjustedPrice || null,
    })

    return { success: true }
  } catch (error) {
    console.error("Error tracking form analytics:", error)
    return { success: false, error: "Failed to track analytics" }
  }
}

// Validate treatment data
export async function validateTreatmentData(
  treatmentData: Partial<CreateTreatmentData>,
  excludeId?: string,
): Promise<string[]> {
  const errors: string[] = []

  // Check required fields
  if (!treatmentData.name || treatmentData.name.trim().length === 0) {
    errors.push("Treatment name is required")
  }

  if (!treatmentData.duration || treatmentData.duration <= 0) {
    errors.push("Treatment duration must be greater than 0")
  }

  if (treatmentData.price === undefined || treatmentData.price < 0) {
    errors.push("Treatment price must be 0 or greater")
  }

  // Check name length
  if (treatmentData.name && treatmentData.name.trim().length > 200) {
    errors.push("Treatment name must be 200 characters or less")
  }

  // Check description length
  if (treatmentData.description && treatmentData.description.trim().length > 1000) {
    errors.push("Treatment description must be 1000 characters or less")
  }

  // Check duration range
  if (treatmentData.duration && (treatmentData.duration < 5 || treatmentData.duration > 480)) {
    errors.push("Treatment duration must be between 5 and 480 minutes")
  }

  // Check price range
  if (treatmentData.price && treatmentData.price > 10000) {
    errors.push("Treatment price must be less than $10,000")
  }

  return errors
}

// Validate addon data
export async function validateAddonData(addonData: Partial<CreateAddonData>, excludeId?: string): Promise<string[]> {
  const errors: string[] = []

  // Check required fields
  if (!addonData.name || addonData.name.trim().length === 0) {
    errors.push("Add-on name is required")
  }

  if (addonData.duration === undefined || addonData.duration < 0) {
    errors.push("Add-on duration must be 0 or greater")
  }

  if (addonData.price === undefined || addonData.price < 0) {
    errors.push("Add-on price must be 0 or greater")
  }

  // Check name length
  if (addonData.name && addonData.name.trim().length > 200) {
    errors.push("Add-on name must be 200 characters or less")
  }

  // Check description length
  if (addonData.description && addonData.description.trim().length > 1000) {
    errors.push("Add-on description must be 1000 characters or less")
  }

  // Check duration range
  if (addonData.duration && addonData.duration > 240) {
    errors.push("Add-on duration must be less than 240 minutes")
  }

  // Check price range
  if (addonData.price && addonData.price > 1000) {
    errors.push("Add-on price must be less than $1,000")
  }

  return errors
}

// Legacy compatibility functions for backward compatibility
export async function getAllTreatments(): Promise<{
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

export async function getAllTreatmentAddons(): Promise<{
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

export async function getTreatmentCategories(): Promise<{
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
export const getAllAddons = getAllTreatmentAddons
export const getAddonCategories = getTreatmentCategories
