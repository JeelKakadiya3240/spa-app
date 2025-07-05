"use server"

import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface Treatment {
  id: string
  category_id: string
  name: string
  description?: string
  duration_minutes?: number
  base_price?: number
  is_active: boolean
  display_order: number
  consent_text?: string
  medical_requirements?: any
  created_at: string
  updated_at: string
  treatment_categories?: TreatmentCategory
  addons?: TreatmentAddon[]
}

export interface TreatmentAddon {
  id: string
  treatment_id: string
  name: string
  description?: string
  price: number
  duration_minutes: number
  is_active: boolean
  display_order: number
  consent_text?: string
  for_leads_only: boolean
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  email: string
  phone?: string
  first_name: string
  last_name: string
  date_of_birth?: string
  status: "lead" | "member"
  total_visits: number
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  treatment_id?: string
  staff_member_id?: string

  // Medical Information
  is_pregnant?: boolean
  is_nursing?: boolean
  has_allergies?: boolean
  allergies_description?: string
  current_medications?: string
  skin_conditions?: string
  recent_procedures?: string
  medical_notes?: string

  // Treatment Information
  treatment_goals?: string
  previous_treatments?: string
  skin_concerns?: string

  // Selected add-ons (only for leads)
  selected_addons: any[]
  total_amount?: number

  // Consent and Completion
  consent_signed: boolean
  consent_signature?: string
  consent_date?: string
  form_completed_by?: string

  // Track client status at time of form
  client_status_at_time: string

  created_at: string
  updated_at: string

  // Related data
  client?: Client
  treatment?: Treatment
  location?: any
  staff_member?: any
}

// Treatment Category Management
export async function getAllTreatmentCategories() {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatment_categories")
      .select("*")
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatment categories error:", error)
      return { error: error.message }
    }

    return { success: true, categories: data || [] }
  } catch (error) {
    console.error("Get treatment categories exception:", error)
    return { error: "Failed to fetch treatment categories" }
  }
}

export async function createTreatmentCategory(categoryData: {
  name: string
  description?: string
  display_order?: number
}) {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatment_categories")
      .insert({
        name: categoryData.name,
        description: categoryData.description || null,
        display_order: categoryData.display_order || 0,
      })
      .select()
      .single()

    if (error) {
      console.error("Create treatment category error:", error)
      return { error: error.message }
    }

    return { success: true, category: data }
  } catch (error) {
    console.error("Create treatment category exception:", error)
    return { error: "Failed to create treatment category" }
  }
}

// Treatment Management
export async function getAllTreatments() {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatments")
      .select(`
        *,
        treatment_categories!inner (
          id,
          name,
          description
        )
      `)
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatments error:", error)
      return { error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("Get treatments exception:", error)
    return { error: "Failed to fetch treatments" }
  }
}

export async function getTreatmentsByCategory(categoryId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatments")
      .select("*")
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatments by category error:", error)
      return { error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("Get treatments by category exception:", error)
    return { error: "Failed to fetch treatments" }
  }
}

export async function createTreatment(treatmentData: {
  category_id: string
  name: string
  description?: string
  duration_minutes?: number
  base_price?: number
  consent_text?: string
  display_order?: number
}) {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatments")
      .insert({
        category_id: treatmentData.category_id,
        name: treatmentData.name,
        description: treatmentData.description || null,
        duration_minutes: treatmentData.duration_minutes || null,
        base_price: treatmentData.base_price || null,
        consent_text: treatmentData.consent_text || null,
        display_order: treatmentData.display_order || 0,
      })
      .select()
      .single()

    if (error) {
      console.error("Create treatment error:", error)
      return { error: error.message }
    }

    return { success: true, treatment: data }
  } catch (error) {
    console.error("Create treatment exception:", error)
    return { error: "Failed to create treatment" }
  }
}

// Treatment Add-ons Management (for leads only)
export async function getTreatmentAddonsForLeads(treatmentId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatment_addons")
      .select("*")
      .eq("treatment_id", treatmentId)
      .eq("is_active", true)
      .eq("for_leads_only", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatment addons error:", error)
      return { error: error.message }
    }

    return { success: true, addons: data || [] }
  } catch (error) {
    console.error("Get treatment addons exception:", error)
    return { error: "Failed to fetch treatment addons" }
  }
}

export async function createTreatmentAddon(addonData: {
  treatment_id: string
  name: string
  description?: string
  price: number
  duration_minutes?: number
  consent_text?: string
  display_order?: number
}) {
  try {
    const { data, error } = await supabaseAdmin
      .from("treatment_addons")
      .insert({
        treatment_id: addonData.treatment_id,
        name: addonData.name,
        description: addonData.description || null,
        price: addonData.price,
        duration_minutes: addonData.duration_minutes || 0,
        consent_text: addonData.consent_text || null,
        display_order: addonData.display_order || 0,
        for_leads_only: true, // All add-ons are for leads only
      })
      .select()
      .single()

    if (error) {
      console.error("Create treatment addon error:", error)
      return { error: error.message }
    }

    return { success: true, addon: data }
  } catch (error) {
    console.error("Create treatment addon exception:", error)
    return { error: "Failed to create treatment addon" }
  }
}

// Client Management
// Removed redundant createClient function

export async function findClientByContact(email?: string, phone?: string) {
  try {
    if (!email && !phone) {
      return { success: true, client: null }
    }

    let query = supabaseAdmin.from("clients").select("*")

    if (email && phone) {
      query = query.or(`email.eq.${email},phone.eq.${phone}`)
    } else if (email) {
      query = query.eq("email", email)
    } else if (phone) {
      query = query.eq("phone", phone)
    }

    const { data, error } = await query.single()

    if (error && error.code !== "PGRST116") {
      console.error("Find client error:", error)
      return { error: error.message }
    }

    return { success: true, client: data }
  } catch (error) {
    console.error("Find client exception:", error)
    return { error: "Failed to find client" }
  }
}

// First Visit Form Management
export async function createFirstVisitForm(formData: {
  client_id: string
  location_id: string
  treatment_id?: string
  staff_member_id?: string

  // Medical Information
  is_pregnant?: boolean
  is_nursing?: boolean
  has_allergies?: boolean
  allergies_description?: string
  current_medications?: string
  skin_conditions?: string
  recent_procedures?: string
  medical_notes?: string

  // Treatment Information
  treatment_goals?: string
  previous_treatments?: string
  skin_concerns?: string

  // Selected add-ons (only for leads)
  selected_addons?: any[]
  total_amount?: number

  // Consent
  consent_signed?: boolean
  consent_signature?: string
  form_completed_by?: string
  client_status_at_time?: string
}) {
  try {
    const { data, error } = await supabaseAdmin
      .from("first_visit_forms")
      .insert({
        client_id: formData.client_id,
        location_id: formData.location_id,
        treatment_id: formData.treatment_id || null,
        staff_member_id: formData.staff_member_id || null,

        is_pregnant: formData.is_pregnant || false,
        is_nursing: formData.is_nursing || false,
        has_allergies: formData.has_allergies || false,
        allergies_description: formData.allergies_description || null,
        current_medications: formData.current_medications || null,
        skin_conditions: formData.skin_conditions || null,
        recent_procedures: formData.recent_procedures || null,
        medical_notes: formData.medical_notes || null,

        treatment_goals: formData.treatment_goals || null,
        previous_treatments: formData.previous_treatments || null,
        skin_concerns: formData.skin_concerns || null,

        selected_addons: formData.selected_addons || [],
        total_amount: formData.total_amount || null,

        consent_signed: formData.consent_signed || false,
        consent_signature: formData.consent_signature || null,
        consent_date: formData.consent_signed ? new Date().toISOString() : null,
        form_completed_by: formData.form_completed_by || null,
        client_status_at_time: formData.client_status_at_time || "lead",
      })
      .select()
      .single()

    if (error) {
      console.error("Create first visit form error:", error)
      return { error: error.message }
    }

    // Create a client visit record
    await supabaseAdmin.from("client_visits").insert({
      client_id: formData.client_id,
      location_id: formData.location_id,
      visit_type: "consultation",
      treatment_id: formData.treatment_id || null,
      staff_member_id: formData.staff_member_id || null,
      notes: "First visit form completed",
      amount_paid: formData.total_amount || 0,
    })

    return { success: true, form: data }
  } catch (error) {
    console.error("Create first visit form exception:", error)
    return { error: "Failed to create first visit form" }
  }
}

export async function getClientHistory(clientId: string) {
  try {
    // Get client basic info
    const { data: client, error: clientError } = await supabaseAdmin
      .from("clients")
      .select("*")
      .eq("id", clientId)
      .single()

    if (clientError) {
      console.error("Get client error:", clientError)
      return { error: clientError.message }
    }

    // Get all visits
    const { data: visits, error: visitsError } = await supabaseAdmin
      .from("client_visits")
      .select(`
        *,
        treatments (name, description),
        locations (name, city),
        user_profiles (first_name, last_name)
      `)
      .eq("client_id", clientId)
      .order("visit_date", { ascending: false })

    if (visitsError) {
      console.error("Get visits error:", visitsError)
      return { error: visitsError.message }
    }

    // Get first visit forms
    const { data: forms, error: formsError } = await supabaseAdmin
      .from("first_visit_forms")
      .select(`
        *,
        treatments (name, description),
        locations (name, city)
      `)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })

    if (formsError) {
      console.error("Get forms error:", formsError)
      return { error: formsError.message }
    }

    // Get contracts if member
    const { data: contracts, error: contractsError } = await supabaseAdmin
      .from("client_contracts")
      .select(`
        *,
        treatments (name, description),
        locations (name, city)
      `)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })

    if (contractsError) {
      console.error("Get contracts error:", contractsError)
    }

    return {
      success: true,
      client,
      visits: visits || [],
      forms: forms || [],
      contracts: contracts || [],
    }
  } catch (error) {
    console.error("Get client history exception:", error)
    return { error: "Failed to fetch client history" }
  }
}

export async function getClientsRequiringAttention(locationId?: string) {
  try {
    // Get leads with 4+ visits (conversion opportunities)
    let query = supabaseAdmin
      .from("clients")
      .select(`
        *,
        client_visits!inner (
          location_id,
          visit_date,
          locations (name, city)
        )
      `)
      .eq("status", "lead")
      .gte("total_visits", 4)

    if (locationId) {
      query = query.eq("client_visits.location_id", locationId)
    }

    const { data: conversionOpportunities, error } = await query.order("total_visits", { ascending: false }).limit(20)

    if (error) {
      console.error("Get conversion opportunities error:", error)
      return { error: error.message }
    }

    return {
      success: true,
      conversionOpportunities: conversionOpportunities || [],
    }
  } catch (error) {
    console.error("Get clients requiring attention exception:", error)
    return { error: "Failed to fetch clients requiring attention" }
  }
}
