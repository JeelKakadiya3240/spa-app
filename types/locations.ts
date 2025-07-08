export interface EffectiveLocation {
  location_id: string
  location_name: string
  location_city: string
  location_state: string
  assigned_at: string
  has_all_access: boolean
}

export interface LocationAssignment {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  assigned_until?: string
  is_active: boolean
}
