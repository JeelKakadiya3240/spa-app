"use client"

import { supabase } from "./supabase"

export interface Treatment {
  id: string
  name: string
  description: string
  duration: number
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
  location_id: string
  created_at: string
  updated_at: string
}

export interface FirstVisitFormData {
  client_id: string
  location_id: string
  medical_conditions?: string
  medications?: string
  allergies?: string
  skin_concerns?: string
  previous_treatments?: string
  treatment_goals?: string
  selected_treatments: string[]
  selected_addons: string[]
  total_amount: number
  notes?: string
  consent_given: boolean
  created_by: string
}

export async function getAllTreatments(): Promise<Treatment[]> {
  try {
    const { data: treatments, error } = await supabase
      .from("treatments")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatments:", error)
      return []
    }

    return treatments || []
  } catch (error) {
    console.error("Exception in getAllTreatments:", error)
    return []
  }
}

export async function getTreatmentAddons(): Promise<TreatmentAddon[]> {
  try {
    const { data: addons, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("is_active", true)
      .order("category", { ascending: true })
      .order("name", { ascending: true })

    if (error) {
      console.error("Error fetching treatment addons:", error)
      return []
    }

    return addons || []
  } catch (error) {
    console.error("Exception in getTreatmentAddons:", error)
    return []
  }
}

export async function findClient(email: string, phone: string): Promise<Client | null> {
  try {
    const { data: clients, error } = await supabase
      .from("clients")
      .select("*")
      .or(`email.eq.${email},phone.eq.${phone}`)
      .limit(1)

    if (error) {
      console.error("Error finding client:", error)
      return null
    }

    return clients && clients.length > 0 ? clients[0] : null
  } catch (error) {
    console.error("Exception in findClient:", error)
    return null
  }
}

export async function createClient(clientData: Partial<Client>): Promise<Client | null> {
  try {
    const { data: client, error } = await supabase.from("clients").insert([clientData]).select().single()

    if (error) {
      console.error("Error creating client:", error)
      return null
    }

    return client
  } catch (error) {
    console.error("Exception in createClient:", error)
    return null
  }
}

export async function createFirstVisitForm(formData: FirstVisitFormData): Promise<{ id: string } | null> {
  try {
    const { data: form, error } = await supabase.from("first_visit_forms").insert([formData]).select("id").single()

    if (error) {
      console.error("Error creating first visit form:", error)
      return null
    }

    return form
  } catch (error) {
    console.error("Exception in createFirstVisitForm:", error)
    return null
  }
}

export async function completeFirstVisitForm(formId: string, completionData: any): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("first_visit_forms")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        ...completionData,
      })
      .eq("id", formId)

    if (error) {
      console.error("Error completing first visit form:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Exception in completeFirstVisitForm:", error)
    return false
  }
}

// Alias for backward compatibility
export const getTreatments = getAllTreatments
