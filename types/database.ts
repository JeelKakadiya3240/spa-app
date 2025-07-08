export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          first_name: string | null
          last_name: string | null
          full_name: string
          role: string
          view_all_locations: boolean
          is_active: boolean
          created_at: string
          updated_at: string
          deactivated_at: string | null
          deactivated_by: string | null
          current_location_id: string | null
        }
        Insert: {
          id: string
          email: string
          first_name?: string | null
          last_name?: string | null
          full_name?: string
          role: string
          view_all_locations?: boolean
          is_active?: boolean
          created_at?: string
          updated_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          current_location_id?: string | null
        }
        Update: {
          id?: string
          email?: string
          first_name?: string | null
          last_name?: string | null
          full_name?: string
          role?: string
          view_all_locations?: boolean
          is_active?: boolean
          created_at?: string
          updated_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          current_location_id?: string | null
        }
      }
      // Add other tables as needed
    }
  }
}
