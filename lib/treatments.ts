import { supabase } from "./supabase"

export interface TreatmentCategory {
  id: string
  name: string
  description?: string
  is_active: boolean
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
  created_at: string
  updated_at: string
  category?: TreatmentCategory
}

export interface TreatmentAddon {
  id: string
  treatment_id: string
  name: string
  description?: string
  price: number
  is_active: boolean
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
  is_lead: boolean
  total_visits: number
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  treatment_id: string
  staff_user_id: string
  location_id: string
  selected_addons: string[]
  medical_conditions?: string
  medications?: string
  allergies?: string
  previous_treatments?: string
  skin_concerns?: string
  treatment_goals?: string
  consent_given: boolean
  consent_signature?: string
  total_amount: number
  status: "draft" | "completed" | "cancelled"
  created_at: string
  updated_at: string
  client?: Client
  treatment?: Treatment
  staff_user?: any
  location?: any
}

// Get all treatment categories
export async function getTreatmentCategories() {
  try {
    const { data, error } = await supabase.from("treatment_categories").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching treatment categories:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Exception fetching treatment categories:", error)
    return { success: false, error: "Failed to fetch treatment categories" }
  }
}

// Get treatments by category
export async function getTreatmentsByCategory(categoryId: string) {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select(`
        *,
        category:treatment_categories(*)
      `)
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching treatments:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Exception fetching treatments:", error)
    return { success: false, error: "Failed to fetch treatments" }
  }
}

// Get treatment add-ons
export async function getTreatmentAddons(treatmentId: string) {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("treatment_id", treatmentId)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching treatment add-ons:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Exception fetching treatment add-ons:", error)
    return { success: false, error: "Failed to fetch treatment add-ons" }
  }
}

// Find client by email or phone
export async function findClient(email?: string, phone?: string) {
  try {
    let query = supabase.from("clients").select("*")

    if (email && phone) {
      query = query.or(`email.eq.${email},phone.eq.${phone}`)
    } else if (email) {
      query = query.eq("email", email)
    } else if (phone) {
      query = query.eq("phone", phone)
    } else {
      return { success: false, error: "Email or phone required" }
    }

    const { data, error } = await query.single()

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found"
      console.error("Error finding client:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || null }
  } catch (error) {
    console.error("Exception finding client:", error)
    return { success: false, error: "Failed to find client" }
  }
}

// Create new client
export async function createClient(clientData: Partial<Client>) {
  try {
    const { data, error } = await supabase
      .from("clients")
      .insert([
        {
          ...clientData,
          is_lead: true,
          total_visits: 0,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Exception creating client:", error)
    return { success: false, error: "Failed to create client" }
  }
}

// Get client visit history
export async function getClientHistory(clientId: string) {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .select(`
        *,
        treatment:treatments(*),
        location:locations(*)
      `)
      .eq("client_id", clientId)
      .eq("status", "completed")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching client history:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data: data || [] }
  } catch (error) {
    console.error("Exception fetching client history:", error)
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
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating first visit form:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Exception creating first visit form:", error)
    return { success: false, error: "Failed to create first visit form" }
  }
}

// Update first visit form
export async function updateFirstVisitForm(formId: string, updates: Partial<FirstVisitForm>) {
  try {
    const { data, error } = await supabase.from("first_visit_forms").update(updates).eq("id", formId).select().single()

    if (error) {
      console.error("Error updating first visit form:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Exception updating first visit form:", error)
    return { success: false, error: "Failed to update first visit form" }
  }
}

// Complete first visit form
export async function completeFirstVisitForm(formId: string) {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .update({ status: "completed" })
      .eq("id", formId)
      .select(`
        *,
        client:clients(*),
        treatment:treatments(*),
        staff_user:user_profiles(*),
        location:locations(*)
      `)
      .single()

    if (error) {
      console.error("Error completing first visit form:", error)
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Exception completing first visit form:", error)
    return { success: false, error: "Failed to complete first visit form" }
  }
}
