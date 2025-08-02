export interface RoomBooking {
  id: string
  room_id: string
  appointment_id?: string
  client_id?: string
  staff_id?: string

  // Booking Details
  booking_type: "appointment" | "maintenance" | "blocked"
  title: string
  description?: string

  // Time Slots
  start_time: string
  end_time: string

  // Status
  status: "confirmed" | "cancelled" | "completed" | "no_show"

  // Metadata
  created_at: string
  updated_at: string
  created_by?: string

  // Joined Data
  room?: {
    id: string
    name: string
    room_type?: {
      id: string
      name: string
      color: string
      icon: string
    }
    location?: {
      id: string
      name: string
    }
  }
  client?: {
    id: string
    full_name: string
    email: string
    phone?: string
  }
  appointment?: {
    id: string
    total_amount: number
    payment_status: string
  }
  equipment_bookings?: EquipmentBooking[]
}

export interface EquipmentBooking {
  id: string
  equipment_id: string
  room_booking_id: string
  quantity_reserved: number
  start_time: string
  end_time: string
  status: "reserved" | "in_use" | "returned" | "cancelled"
  created_at: string
  updated_at: string

  equipment?: {
    id: string
    name: string
    is_portable: boolean
  }
}

export interface TreatmentRoomRequirement {
  id: string
  treatment_id: string
  room_type_id: string
  is_required: boolean
  is_preferred: boolean
  priority: number
  created_at: string

  treatment?: {
    id: string
    name: string
  }
  room_type?: {
    id: string
    name: string
    color: string
    icon: string
  }
}

export interface BookingConflict {
  id: string
  conflict_type: "room_double_booking" | "equipment_shortage" | "staff_unavailable" | "maintenance_conflict"
  severity: "low" | "medium" | "high" | "critical"
  room_booking_id?: string
  conflicting_booking_id?: string
  equipment_id?: string
  title: string
  description?: string
  status: "unresolved" | "resolved" | "ignored"
  resolution_notes?: string
  resolved_at?: string
  resolved_by?: string
  created_at: string
  updated_at: string

  room_booking?: RoomBooking
  conflicting_booking?: RoomBooking
  equipment?: {
    id: string
    name: string
  }
}

export interface AvailabilitySlot {
  start_time: string
  end_time: string
  is_available: boolean
  room_id?: string
  room_name?: string
  room_type?: string
  conflicts?: string[]
}

export interface CreateRoomBookingData {
  room_id: string
  appointment_id?: string
  client_id?: string
  staff_id?: string
  booking_type: "appointment" | "maintenance" | "blocked"
  title: string
  description?: string
  start_time: string
  end_time: string
  equipment_requirements?: Array<{
    equipment_id: string
    quantity: number
  }>
}

export interface BookingAvailabilityQuery {
  location_id?: string
  treatment_ids?: string[]
  start_date: string
  end_date: string
  duration_minutes: number
  preferred_room_type_id?: string
}

export interface RoomAvailabilityResult {
  room: {
    id: string
    name: string
    room_type: {
      id: string
      name: string
      color: string
      icon: string
    }
    location: {
      id: string
      name: string
    }
  }
  available_slots: AvailabilitySlot[]
  equipment_conflicts: Array<{
    equipment_id: string
    equipment_name: string
    required_quantity: number
    available_quantity: number
  }>
}
