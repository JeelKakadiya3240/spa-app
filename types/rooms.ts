export interface RoomType {
  id: string
  name: string
  description?: string
  color: string
  icon: string
  allows_multiple_rooms: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Equipment {
  id: string
  name: string
  description?: string
  is_portable: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface RoomEquipment {
  id: string
  room_id: string
  equipment_id: string
  is_built_in: boolean
  quantity: number
  is_active: boolean
  equipment: Equipment
}

export interface Room {
  id: string
  location_id: string
  room_type_id: string
  name: string
  description?: string
  capacity: number
  is_active: boolean
  created_at: string
  updated_at: string
  room_type?: RoomType
  location?: {
    id: string
    name: string
    slug: string
  }
  room_equipment?: RoomEquipment[]
}

export interface CreateRoomData {
  location_id: string
  room_type_id: string
  name: string
  description?: string
  capacity?: number
}

export interface UpdateRoomData {
  name?: string
  description?: string
  capacity?: number
  is_active?: boolean
}
