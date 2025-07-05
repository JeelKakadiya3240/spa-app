import { supabase } from "./supabase"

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
  base_price: number
  duration_minutes: number
  is_active: boolean
  display_order: number
  consent_text?: string
  created_at: string
  updated_at: string
  treatment_categories?: TreatmentCategory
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
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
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

  // Selected add-ons (JSON array)
  selected_addons: string[]
  total_amount?: number

  // Consent and Completion
  consent_signed: boolean
  consent_signature?: string
  consent_date?: string
  form_completed_by?: string

  // Track client status at time of form
  client_status_at_time: string

  // Form status
  status: "draft" | "completed" | "cancelled"

  created_at: string
  updated_at: string

  // Related data
  client?: Client
  treatment?: Treatment
  location?: any
  staff_member?: any
}

// Get all treatment categories
export async function getAllTreatmentCategories() {
  try {
    const { data, error } = await supabase
      .from("treatment_categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatment categories error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, categories: data || [] }
  } catch (error) {
    console.error("Get treatment categories exception:", error)
    return { success: false, error: "Failed to fetch treatment categories" }
  }
}

// Get all treatments with categories
export async function getAllTreatments() {
  try {
    const { data, error } = await supabase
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
      return { success: false, error: error.message }
    }

    return { success: true, treatments: data || [] }
  } catch (error) {
    console.error("Get treatments exception:", error)
    return { success: false, error: "Failed to fetch treatments" }
  }
}

// Get treatments by category
export async function getTreatmentsByCategory(categoryId: string) {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        treatment_categories (
          id,
          name,
          description
        )
      `)
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatments by category error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Get treatments by category exception:", error)
    return { success: false, error: "Failed to fetch treatments" }
  }
}

// Get treatment add-ons for leads only
export async function getTreatmentAddonsForLeads(treatmentId: string) {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("treatment_id", treatmentId)
      .eq("is_active", true)
      .eq("for_leads_only", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatment addons error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, addons: data || [] }
  } catch (error) {
    console.error("Get treatment addons exception:", error)
    return { success: false, error: "Failed to fetch treatment addons" }
  }
}

// Get all treatment add-ons
export async function getTreatmentAddons(treatmentId: string) {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("treatment_id", treatmentId)
      .eq("is_active", true)
      .order("display_order", { ascending: true })

    if (error) {
      console.error("Get treatment addons error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Get treatment addons exception:", error)
    return { success: false, error: "Failed to fetch treatment addons" }
  }
}

// Find client by email or phone
export async function findClientByContact(email?: string, phone?: string) {
  try {
    if (!email && !phone) {
      return { success: true, client: null }
    }

    let query = supabase.from("clients").select("*")

    if (email && phone) {
      query = query.or(`email.eq.${email},phone.eq.${phone}`)
    } else if (email) {
      query = query.eq("email", email)
    } else if (phone) {
      query = query.eq("phone", phone)
    }

    const { data, error } = await query.single()

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found"
      console.error("Find client error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, client: data }
  } catch (error) {
    console.error("Find client exception:", error)
    return { success: false, error: "Failed to find client" }
  }
}

// Find client (alias for compatibility)
export async function findClient(email?: string, phone?: string) {
  return findClientByContact(email, phone)
}

// Create new client
export async function createClient(clientData: Partial<Client>) {
  try {
    const { data, error } = await supabase
      .from("clients")
      .insert([
        {
          ...clientData,
          status: "lead",
          total_visits: 0,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Create client error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Create client exception:", error)
    return { success: false, error: "Failed to create client" }
  }
}

// Get client history
export async function getClientHistory(clientId: string) {
  try {
    // Get client basic info
    const { data: client, error: clientError } = await supabase.from("clients").select("*").eq("id", clientId).single()

    if (clientError) {
      console.error("Get client error:", clientError)
      return { success: false, error: clientError.message }
    }

    // Get all visits
    const { data: visits, error: visitsError } = await supabase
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
      return { success: false, error: visitsError.message }
    }

    // Get first visit forms
    const { data: forms, error: formsError } = await supabase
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
      return { success: false, error: formsError.message }
    }

    return {
      success: true,
      client,
      visits: visits || [],
      forms: forms || [],
    }
  } catch (error) {
    console.error("Get client history exception:", error)
    return { success: false, error: "Failed to fetch client history" }
  }
}

// Create first visit form
export async function createFirstVisitForm(formData: Partial<FirstVisitForm>) {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .insert([
        {
          ...formData,
          status: "draft",
          selected_addons: formData.selected_addons || [],
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Create first visit form error:", error)
      return { success: false, error: error.message }
    }

    // Create a client visit record
    if (formData.client_id && formData.location_id) {
      await supabase.from("client_visits").insert({
        client_id: formData.client_id,
        location_id: formData.location_id,
        visit_type: "first_visit_form",
        treatment_id: formData.treatment_id || null,
        staff_member_id: formData.staff_member_id || null,
        notes: "First visit form created",
        amount_paid: formData.total_amount || 0,
      })
    }

    return { success: true, form: data }
  } catch (error) {
    console.error("Create first visit form exception:", error)
    return { success: false, error: "Failed to create first visit form" }
  }
}

// Update first visit form
export async function updateFirstVisitForm(formId: string, updates: Partial<FirstVisitForm>) {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", formId)
      .select()
      .single()

    if (error) {
      console.error("Update first visit form error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Update first visit form exception:", error)
    return { success: false, error: "Failed to update first visit form" }
  }
}

// Complete first visit form
export async function completeFirstVisitForm(formId: string) {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .update({
        status: "completed",
        consent_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", formId)
      .select(`
        *,
        client:clients(*),
        treatment:treatments(*),
        staff_member:user_profiles(*),
        location:locations(*)
      `)
      .single()

    if (error) {
      console.error("Complete first visit form error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Complete first visit form exception:", error)
    return { success: false, error: "Failed to complete first visit form" }
  }
}

// Get clients requiring attention (leads with multiple visits)
export async function getClientsRequiringAttention(locationId?: string) {
  try {
    // Get leads with 4+ visits (conversion opportunities)
    let query = supabase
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

    if (locationId && locationId !== "all") {
      query = query.eq("client_visits.location_id", locationId)
    }

    const { data: conversionOpportunities, error } = await query.order("total_visits", { ascending: false }).limit(20)

    if (error) {
      console.error("Get conversion opportunities error:", error)
      return { success: false, error: error.message }
    }

    return {
      success: true,
      conversionOpportunities: conversionOpportunities || [],
    }
  } catch (error) {
    console.error("Get clients requiring attention exception:", error)
    return { success: false, error: "Failed to fetch clients requiring attention" }
  }
}
