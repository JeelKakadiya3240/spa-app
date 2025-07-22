export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      // User Management Tables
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
          primary_location_id: string | null
          phone: string | null
          location_ids: string[] | null
          reactivated_at: string | null
          reactivated_by: string | null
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
          primary_location_id?: string | null
          phone?: string | null
          location_ids?: string[] | null
          reactivated_at?: string | null
          reactivated_by?: string | null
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
          primary_location_id?: string | null
          phone?: string | null
          location_ids?: string[] | null
          reactivated_at?: string | null
          reactivated_by?: string | null
        }
      }

      user_location_assignments: {
        Row: {
          id: string
          user_id: string
          location_id: string
          assigned_at: string
          assigned_by: string | null
          is_active: boolean
          assigned_until: string | null
          updated_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          location_id: string
          assigned_at?: string
          assigned_by?: string | null
          is_active?: boolean
          assigned_until?: string | null
          updated_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          location_id?: string
          assigned_at?: string
          assigned_by?: string | null
          is_active?: boolean
          assigned_until?: string | null
          updated_at?: string
          created_at?: string
        }
      }

      user_activity: {
        Row: {
          id: string
          user_id: string
          location_id: string | null
          activity_type: string
          activity_description: string | null
          metadata: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          location_id?: string | null
          activity_type: string
          activity_description?: string | null
          metadata?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          location_id?: string | null
          activity_type?: string
          activity_description?: string | null
          metadata?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
      }

      // Location Management Tables
      locations: {
        Row: {
          id: string
          name: string
          timezone: string | null
          created_at: string
          updated_at: string
          address: string | null
          city: string | null
          state: string | null
          zip_code: string | null
          phone: string | null
          email: string | null
          is_active: boolean
          slug: string | null
          description: string | null
        }
        Insert: {
          id?: string
          name: string
          timezone?: string | null
          created_at?: string
          updated_at?: string
          address?: string | null
          city?: string | null
          state?: string | null
          zip_code?: string | null
          phone?: string | null
          email?: string | null
          is_active?: boolean
          slug?: string | null
          description?: string | null
        }
        Update: {
          id?: string
          name?: string
          timezone?: string | null
          created_at?: string
          updated_at?: string
          address?: string | null
          city?: string | null
          state?: string | null
          zip_code?: string | null
          phone?: string | null
          email?: string | null
          is_active?: boolean
          slug?: string | null
          description?: string | null
        }
      }

      // Treatment Management Tables
      treatments: {
        Row: {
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
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          duration: number
          base_price: number
          treatment_categories?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          consent_required?: boolean | null
          consent_text?: string | null
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          duration?: number
          base_price?: number
          treatment_categories?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          consent_required?: boolean | null
          consent_text?: string | null
        }
      }

      treatment_categories: {
        Row: {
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
        Insert: {
          id?: string
          name: string
          description?: string | null
          is_active?: boolean
          display_order?: number | null
          created_at?: string
          updated_at?: string
          color?: string | null
          icon?: string | null
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          is_active?: boolean
          display_order?: number | null
          created_at?: string
          updated_at?: string
          color?: string | null
          icon?: string | null
        }
      }

      treatment_addons: {
        Row: {
          id: string
          treatment_id: string | null
          name: string
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
          duration: number | null
          base_price: number
          consent_required: boolean | null
          consent_text: string | null
        }
        Insert: {
          id?: string
          treatment_id?: string | null
          name: string
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          duration?: number | null
          base_price: number
          consent_required?: boolean | null
          consent_text?: string | null
        }
        Update: {
          id?: string
          treatment_id?: string | null
          name?: string
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          duration?: number | null
          base_price?: number
          consent_required?: boolean | null
          consent_text?: string | null
        }
      }

      treatment_addon_associations: {
        Row: {
          id: string
          treatment_id: string
          addon_id: string
          created_at: string
          updated_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          treatment_id: string
          addon_id: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          treatment_id?: string
          addon_id?: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
      }

      location_treatments: {
        Row: {
          id: string
          location_id: string
          treatment_id: string
          price_adjustment: number | null
          created_at: string
          updated_at: string
          is_active: boolean
          price: number | null
          duration_minutes: number | null
        }
        Insert: {
          id?: string
          location_id: string
          treatment_id: string
          price_adjustment?: number | null
          created_at?: string
          updated_at?: string
          is_active?: boolean
          price?: number | null
          duration_minutes?: number | null
        }
        Update: {
          id?: string
          location_id?: string
          treatment_id?: string
          price_adjustment?: number | null
          created_at?: string
          updated_at?: string
          is_active?: boolean
          price?: number | null
          duration_minutes?: number | null
        }
      }

      location_treatment_price_history: {
        Row: {
          id: string
          location_id: string
          treatment_id: string
          old_price: number | null
          new_price: number | null
          old_price_adjustment: number | null
          new_price_adjustment: number | null
          old_duration_minutes: number | null
          new_duration_minutes: number | null
          change_type: string | null
          changed_by: string | null
          changed_at: string
          reason: string | null
        }
        Insert: {
          id?: string
          location_id: string
          treatment_id: string
          old_price?: number | null
          new_price?: number | null
          old_price_adjustment?: number | null
          new_price_adjustment?: number | null
          old_duration_minutes?: number | null
          new_duration_minutes?: number | null
          change_type?: string | null
          changed_by?: string | null
          changed_at: string
          reason?: string | null
        }
        Update: {
          id?: string
          location_id?: string
          treatment_id?: string
          old_price?: number | null
          new_price?: number | null
          old_price_adjustment?: number | null
          new_price_adjustment?: number | null
          old_duration_minutes?: number | null
          new_duration_minutes?: number | null
          change_type?: string | null
          changed_by?: string | null
          changed_at?: string
          reason?: string | null
        }
      }
    }
  }
}
