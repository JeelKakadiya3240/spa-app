"use server"

import { createClient } from "@supabase/supabase-js"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category: string
  is_active: boolean
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  category: string
  is_active: boolean
}

interface LocationFirstVisitFormData {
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

interface FormAnalyticsData {
  locationId: string
  locationSlug: string
  treatmentId?: string
  addonId?: string
  actionType: "selected" | "deselected" | "viewed"
  basePrice?: number
  adjustedPrice?: number
  formId?: string
}

interface Client {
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

interface CreateClientData {
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  emergencyContact: string
  emergencyPhone: string
}

interface FirstVisitFormData {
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

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function getAllTreatments() {
  try {
    const { data: treatments, error } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatments }
  } catch (error) {
    console.error("Error fetching treatments:", error)
    return { error: "Failed to fetch treatments" }
  }
}

export async function getAllTreatmentAddons() {
  try {
    const { data: addons, error } = await supabaseAdmin
      .from("treatment_addons")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      return { error: error.message }
    }

    return { success: true, addons }
  } catch (error) {
    console.error("Error fetching treatment addons:", error)
    return { error: "Failed to fetch treatment addons" }
  }
}

export async function getTreatmentAddons() {
  // Alias for getAllTreatmentAddons for backward compatibility
  return getAllTreatmentAddons()
}

export async function getTreatmentCategories() {
  try {
    const { data: categories, error } = await supabaseAdmin
      .from("treatments")
      .select("category")
      .eq("is_active", true)
      .order("category")

    if (error) {
      return { error: error.message }
    }

    const uniqueCategories = [...new Set(categories?.map((c) => c.category) || [])]
    return { success: true, categories: uniqueCategories }
  } catch (error) {
    console.error("Error fetching treatment categories:", error)
    return { error: "Failed to fetch categories" }
  }
}

export async function getAddonCategories() {
  try {
    const { data: categories, error } = await supabaseAdmin
      .from("treatment_addons")
      .select("category")
      .eq("is_active", true)
      .order("category")

    if (error) {
      return { error: error.message }
    }

    const uniqueCategories = [...new Set(categories?.map((c) => c.category) || [])]
    return { success: true, categories: uniqueCategories }
  } catch (error) {
    console.error("Error fetching addon categories:", error)
    return { error: "Failed to fetch categories" }
  }
}

export async function getTreatmentStats() {
  try {
    const [treatmentsResult, addonsResult] = await Promise.all([
      supabaseAdmin.from("treatments").select("id, is_active").eq("is_active", true),
      supabaseAdmin.from("treatment_addons").select("id, is_active").eq("is_active", true),
    ])

    if (treatmentsResult.error) {
      return { error: treatmentsResult.error.message }
    }
    if (addonsResult.error) {
      return { error: addonsResult.error.message }
    }

    const stats = {
      totalTreatments: treatmentsResult.data?.length || 0,
      totalAddons: addonsResult.data?.length || 0,
      totalItems: (treatmentsResult.data?.length || 0) + (addonsResult.data?.length || 0),
    }

    return { success: true, stats }
  } catch (error) {
    console.error("Error fetching treatment stats:", error)
    return { error: "Failed to fetch stats" }
  }
}

export async function createLocationFirstVisitForm(formData: LocationFirstVisitFormData) {
  try {
    // Calculate base amount and location adjustments
    let baseAmount = 0
    let locationAdjustments = 0

    // Get treatment pricing details
    for (const treatmentId of formData.selectedTreatments) {
      const { data: locationTreatment } = await supabaseAdmin
        .from("location_treatments")
        .select(`
          price_adjustment,
          treatments:treatment_id (base_price)
        `)
        .eq("location_id", formData.locationId)
        .eq("treatment_id", treatmentId)
        .single()

      if (locationTreatment?.treatments) {
        baseAmount += locationTreatment.treatments.base_price
        locationAdjustments += locationTreatment.price_adjustment || 0
      }
    }

    // Get addon pricing details
    for (const addonId of formData.selectedAddons) {
      const { data: locationAddon } = await supabaseAdmin
        .from("location_addons")
        .select(`
          price_adjustment,
          treatment_addons:addon_id (base_price)
        `)
        .eq("location_id", formData.locationId)
        .eq("addon_id", addonId)
        .single()

      if (locationAddon?.treatment_addons) {
        baseAmount += locationAddon.treatment_addons.base_price
        locationAdjustments += locationAddon.price_adjustment || 0
      }
    }

    // Create the first visit form
    const { data: form, error: formError } = await supabaseAdmin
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
      return { error: formError.message }
    }

    // Track final analytics for form completion
    await trackFormAnalytics({
      locationId: formData.locationId,
      locationSlug: formData.locationSlug,
      actionType: "viewed",
      formId: form.id,
    })

    return { success: true, formId: form.id }
  } catch (error) {
    console.error("Error creating location first visit form:", error)
    return { error: "Failed to create form" }
  }
}

export async function trackFormAnalytics(data: FormAnalyticsData) {
  try {
    await supabaseAdmin.from("form_analytics").insert({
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
    return { error: "Failed to track analytics" }
  }
}

export async function getFirstVisitForm(formId: string) {
  try {
    const { data: form, error } = await supabaseAdmin
      .from("first_visit_forms")
      .select(`
        *,
        locations (name, city, state)
      `)
      .eq("id", formId)
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, form }
  } catch (error) {
    console.error("Error fetching first visit form:", error)
    return { error: "Failed to fetch form" }
  }
}

export async function getLocationFormStats(locationId: string, days = 30) {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Get form completion stats
    const { data: forms, error: formsError } = await supabaseAdmin
      .from("first_visit_forms")
      .select("id, total_amount, time_to_complete, created_at, selected_treatments, selected_addons")
      .eq("location_id", locationId)
      .gte("created_at", startDate.toISOString())

    if (formsError) {
      return { error: formsError.message }
    }

    // Get analytics data
    const { data: analytics, error: analyticsError } = await supabaseAdmin
      .from("form_analytics")
      .select(`
        treatment_id,
        addon_id,
        action_type,
        treatments:treatment_id (name, category),
        treatment_addons:addon_id (name, category)
      `)
      .eq("location_id", locationId)
      .gte("timestamp", startDate.toISOString())

    if (analyticsError) {
      console.warn("Error fetching analytics:", analyticsError.message)
    }

    // Process stats
    const totalForms = forms?.length || 0
    const totalRevenue = forms?.reduce((sum, form) => sum + (form.total_amount || 0), 0) || 0
    const avgCompletionTime = forms?.length
      ? forms.reduce((sum, form) => sum + (form.time_to_complete || 0), 0) / forms.length
      : 0

    // Treatment selection frequency
    const treatmentSelections: Record<string, number> = {}
    const addonSelections: Record<string, number> = {}

    forms?.forEach((form) => {
      form.selected_treatments?.forEach((treatmentId: string) => {
        treatmentSelections[treatmentId] = (treatmentSelections[treatmentId] || 0) + 1
      })
      form.selected_addons?.forEach((addonId: string) => {
        addonSelections[addonId] = (addonSelections[addonId] || 0) + 1
      })
    })

    return {
      success: true,
      stats: {
        totalForms,
        totalRevenue,
        avgCompletionTime: Math.round(avgCompletionTime),
        treatmentSelections,
        addonSelections,
        analytics: analytics || [],
      },
    }
  } catch (error) {
    console.error("Error fetching location form stats:", error)
    return { error: "Failed to fetch stats" }
  }
}

export async function createTreatment(treatmentData: Omit<Treatment, "id" | "is_active">) {
  try {
    const { data: treatment, error } = await supabaseAdmin
      .from("treatments")
      .insert({
        ...treatmentData,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatment }
  } catch (error) {
    console.error("Error creating treatment:", error)
    return { error: "Failed to create treatment" }
  }
}

export async function createTreatmentAddon(addonData: Omit<TreatmentAddon, "id" | "is_active">) {
  try {
    const { data: addon, error } = await supabaseAdmin
      .from("treatment_addons")
      .insert({
        ...addonData,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, addon }
  } catch (error) {
    console.error("Error creating treatment addon:", error)
    return { error: "Failed to create addon" }
  }
}

export async function updateTreatment(treatmentId: string, treatmentData: Partial<Treatment>) {
  try {
    const { data: treatment, error } = await supabaseAdmin
      .from("treatments")
      .update(treatmentData)
      .eq("id", treatmentId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatment }
  } catch (error) {
    console.error("Error updating treatment:", error)
    return { error: "Failed to update treatment" }
  }
}

export async function updateTreatmentAddon(addonId: string, addonData: Partial<TreatmentAddon>) {
  try {
    const { data: addon, error } = await supabaseAdmin
      .from("treatment_addons")
      .update(addonData)
      .eq("id", addonId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, addon }
  } catch (error) {
    console.error("Error updating treatment addon:", error)
    return { error: "Failed to update treatment addon" }
  }
}

export async function deleteTreatment(treatmentId: string) {
  try {
    const { data: treatment, error } = await supabaseAdmin
      .from("treatments")
      .update({ is_active: false })
      .eq("id", treatmentId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, treatment }
  } catch (error) {
    console.error("Error deleting treatment:", error)
    return { error: "Failed to delete treatment" }
  }
}

export async function deleteTreatmentAddon(addonId: string) {
  try {
    const { data: addon, error } = await supabaseAdmin
      .from("treatment_addons")
      .update({ is_active: false })
      .eq("id", addonId)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, addon }
  } catch (error) {
    console.error("Error deleting treatment addon:", error)
    return { error: "Failed to delete treatment addon" }
  }
}

// Client management functions
export async function findClient(email: string) {
  try {
    const { data: client, error } = await supabaseAdmin
      .from("clients")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("is_active", true)
      .single()

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found"
      return { error: error.message }
    }

    return { success: true, client: client || null }
  } catch (error) {
    console.error("Error finding client:", error)
    return { error: "Failed to find client" }
  }
}

export async function createNewClient(clientData: CreateClientData) {
  try {
    const { data: client, error } = await supabaseAdmin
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
      return { error: error.message }
    }

    return { success: true, client }
  } catch (error) {
    console.error("Error creating client:", error)
    return { error: "Failed to create client" }
  }
}

export async function createFirstVisitForm(formData: FirstVisitFormData) {
  try {
    // First, try to find existing client
    const { client: existingClient } = await findClient(formData.clientInfo.email)

    let clientId: string

    if (existingClient) {
      clientId = existingClient.id
    } else {
      // Create new client
      const { client: newClient, error: clientError } = await createNewClient(formData.clientInfo)
      if (clientError || !newClient) {
        return { error: clientError || "Failed to create client" }
      }
      clientId = newClient.id
    }

    // Create the first visit form
    const { data: form, error: formError } = await supabaseAdmin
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
      return { error: formError.message }
    }

    return { success: true, formId: form.id, clientId }
  } catch (error) {
    console.error("Error creating first visit form:", error)
    return { error: "Failed to create form" }
  }
}

// Export createClient as an alias for createNewClient
export { createNewClient as createClient }

// Add this export at the end of the file
export const getAllAddons = getAllTreatmentAddons
