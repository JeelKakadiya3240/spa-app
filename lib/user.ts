import { supabase } from "./supabaseClient"

export interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  full_name: string
  role: string
  is_active: boolean
  location_ids: string[]
  current_location_id?: string
  created_at: string
  updated_at: string
}

export interface CreateUserData {
  email: string
  first_name: string
  last_name: string
  role: string
  location_ids?: string[]
}

export interface UpdateUserData {
  first_name?: string
  last_name?: string
  role?: string
  is_active?: boolean
  location_ids?: string[]
  current_location_id?: string
}

// Get current user with profile
export async function getCurrentUserWithProfile(): Promise<UserProfile | null> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      console.error("Auth error:", authError)
      return null
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("Profile error:", profileError)
      return null
    }

    return profile
  } catch (error) {
    console.error("Error getting current user with profile:", error)
    return null
  }
}

// Create user
export async function createUser(userData: CreateUserData): Promise<UserProfile> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .insert([
        {
          ...userData,
          full_name: `${userData.first_name} ${userData.last_name}`,
          is_active: true,
          location_ids: userData.location_ids || [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating user:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in createUser:", error)
    throw error
  }
}

// Update user
export async function updateUser(userId: string, updates: UpdateUserData): Promise<UserProfile> {
  try {
    const updateData: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    }

    if (updates.first_name || updates.last_name) {
      // Get current user data to build full_name
      const { data: currentUser } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", userId)
        .single()

      const firstName = updates.first_name || currentUser?.first_name || ""
      const lastName = updates.last_name || currentUser?.last_name || ""
      updateData.full_name = `${firstName} ${lastName}`
    }

    const { data, error } = await supabase.from("user_profiles").update(updateData).eq("id", userId).select().single()

    if (error) {
      console.error("Error updating user:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in updateUser:", error)
    throw error
  }
}

// Set current location for user
export async function setCurrentLocation(userId: string, locationId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({
        current_location_id: locationId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error setting current location:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in setCurrentLocation:", error)
    throw error
  }
}

// Get user by ID
export async function getUserById(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").eq("id", userId).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching user:", error)
      throw error
    }

    return data
  } catch (error) {
    console.error("Error in getUserById:", error)
    throw error
  }
}

// Get all users
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase.from("user_profiles").select("*").order("first_name")

    if (error) {
      console.error("Error fetching users:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getAllUsers:", error)
    throw error
  }
}

// Delete user (soft delete)
export async function deleteUser(userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      console.error("Error deleting user:", error)
      throw error
    }
  } catch (error) {
    console.error("Error in deleteUser:", error)
    throw error
  }
}

// Search users
export async function searchUsers(query: string): Promise<UserProfile[]> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%`)
      .eq("is_active", true)
      .order("first_name")

    if (error) {
      console.error("Error searching users:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in searchUsers:", error)
    throw error
  }
}
