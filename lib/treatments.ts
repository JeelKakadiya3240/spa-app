import { supabase } from "./supabase"

export interface Treatment {
  id: string
  name: string
  description: string
  duration_minutes: number
  price: number
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  date_of_birth?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  medical_conditions?: string
  medications?: string
  allergies?: string
  skin_type?: string
  skin_concerns?: string
  previous_treatments?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface FirstVisitForm {
  id: string
  client_id: string
  location_id: string
  staff_id: string
  medical_conditions?: string
  medications?: string
  allergies?: string
  skin_type?: string
  skin_concerns?: string
  previous_treatments?: string
  treatment_goals?: string
  selected_treatments: string[]
  selected_addons: string[]
  total_amount: number
  consent_given: boolean
  status: "draft" | "completed"
  completed_at?: string
  notes?: string
  created_at: string
  updated_at: string
}

export async function getAllTreatments(): Promise<Treatment[]> {
  try {
    const { data, error } = await supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatments:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllTreatments:", error)
    return []
  }
}

export async function getTreatments(): Promise<Treatment[]> {
  return getAllTreatments()
}

export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatment addons:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getTreatmentAddons:", error)
    return []
  }
}

export async function findClient(email: string, phone?: string): Promise<Client | null> {
  try {
    let query = supabase.from("clients").select("*").eq("email", email.toLowerCase().trim())

    if (phone) {
      query = query.or(`phone.eq.${phone.replace(/\D/g, "")}`)
    }

    const { data, error } = await query.single()

    if (error && error.code !== "PGRST116") {
      console.error("Error finding client:", error)
      return null
    }

    return data || null
  } catch (error) {
    console.error("Error in findClient:", error)
    return null
  }
}

export async function createClient(
  clientData: Omit<Client, "id" | "created_at" | "updated_at">,
): Promise<Client | null> {
  try {
    const { data, error } = await supabase
      .from("clients")
      .insert([
        {
          ...clientData,
          email: clientData.email.toLowerCase().trim(),
          phone: clientData.phone.replace(/\D/g, ""),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error in createClient:", error)
    return null
  }
}

export async function createFirstVisitForm(
  formData: Omit<FirstVisitForm, "id" | "created_at" | "updated_at">,
): Promise<FirstVisitForm | null> {
  try {
    const { data, error } = await supabase.from("first_visit_forms").insert([formData]).select().single()

    if (error) {
      console.error("Error creating first visit form:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error in createFirstVisitForm:", error)
    return null
  }
}

export async function completeFirstVisitForm(
  formId: string,
  updates: Partial<FirstVisitForm>,
): Promise<FirstVisitForm | null> {
  try {
    const { data, error } = await supabase
      .from("first_visit_forms")
      .update({
        ...updates,
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", formId)
      .select()
      .single()

    if (error) {
      console.error("Error completing first visit form:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error in completeFirstVisitForm:", error)
    return null
  }
}
