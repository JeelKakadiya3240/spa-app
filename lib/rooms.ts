"use server"

import { createServiceRoleClient } from "@/lib/supabase"
import type { Room, RoomType, Equipment, CreateRoomData, UpdateRoomData } from "@/types/rooms"

const supabase = createServiceRoleClient()

// Room Types
export async function getRoomTypes(): Promise<RoomType[]> {
  try {
    const { data: roomTypes, error } = await supabase.from("room_types").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching room types:", error)
      throw new Error("Failed to fetch room types")
    }

    return roomTypes || []
  } catch (error) {
    console.error("Error in getRoomTypes:", error)
    throw error
  }
}

// Equipment
export async function getEquipment(): Promise<Equipment[]> {
  try {
    const { data: equipment, error } = await supabase.from("equipment").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching equipment:", error)
      throw new Error("Failed to fetch equipment")
    }

    return equipment || []
  } catch (error) {
    console.error("Error in getEquipment:", error)
    throw error
  }
}

// Rooms
export async function getRooms(locationId?: string, includeInactive = false): Promise<Room[]> {
  try {
    let query = supabase
      .from("rooms")
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug),
        room_equipment(
          id,
          quantity,
          is_built_in,
          equipment:equipment(*)
        )
      `)
      .order("name")

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data: rooms, error } = await query

    if (error) {
      console.error("Error fetching rooms:", error)
      throw new Error("Failed to fetch rooms")
    }

    return rooms || []
  } catch (error) {
    console.error("Error in getRooms:", error)
    throw error
  }
}

export async function getRoomById(roomId: string): Promise<Room | null> {
  try {
    const { data: room, error } = await supabase
      .from("rooms")
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug),
        room_equipment(
          id,
          quantity,
          is_built_in,
          equipment:equipment(*)
        )
      `)
      .eq("id", roomId)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return null
      }
      console.error("Error fetching room:", error)
      throw new Error("Failed to fetch room")
    }

    return room
  } catch (error) {
    console.error("Error in getRoomById:", error)
    throw error
  }
}

export async function createRoom(roomData: CreateRoomData): Promise<Room> {
  try {
    const { data: room, error } = await supabase
      .from("rooms")
      .insert([roomData])
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error creating room:", error)
      if (error.code === "23505") {
        throw new Error("Room name already exists at this location")
      }
      throw new Error("Failed to create room")
    }

    return room
  } catch (error) {
    console.error("Error in createRoom:", error)
    throw error
  }
}

export async function updateRoom(roomId: string, updates: UpdateRoomData): Promise<Room> {
  try {
    const { data: room, error } = await supabase
      .from("rooms")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", roomId)
      .select(`
        *,
        room_type:room_types(*),
        location:locations(id, name, slug)
      `)
      .single()

    if (error) {
      console.error("Error updating room:", error)
      if (error.code === "23505") {
        throw new Error("Room name already exists at this location")
      }
      throw new Error("Failed to update room")
    }

    return room
  } catch (error) {
    console.error("Error in updateRoom:", error)
    throw error
  }
}

export async function deleteRoom(roomId: string): Promise<boolean> {
  try {
    // Check if room has any bookings
    const { data: bookings } = await supabase.from("room_bookings").select("id").eq("room_id", roomId).limit(1)

    if (bookings && bookings.length > 0) {
      throw new Error("Cannot delete room with existing bookings")
    }

    const { error } = await supabase.from("rooms").delete().eq("id", roomId)

    if (error) {
      console.error("Error deleting room:", error)
      throw new Error("Failed to delete room")
    }

    return true
  } catch (error) {
    console.error("Error in deleteRoom:", error)
    throw error
  }
}

// Room Equipment Management
export async function assignEquipmentToRoom(
  roomId: string,
  equipmentId: string,
  isBuiltIn = true,
  quantity = 1,
): Promise<boolean> {
  try {
    const { error } = await supabase.from("room_equipment").insert([
      {
        room_id: roomId,
        equipment_id: equipmentId,
        is_built_in: isBuiltIn,
        quantity,
      },
    ])

    if (error) {
      console.error("Error assigning equipment to room:", error)
      if (error.code === "23505") {
        throw new Error("Equipment already assigned to this room")
      }
      throw new Error("Failed to assign equipment to room")
    }

    return true
  } catch (error) {
    console.error("Error in assignEquipmentToRoom:", error)
    throw error
  }
}

export async function removeEquipmentFromRoom(roomId: string, equipmentId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("room_equipment")
      .delete()
      .eq("room_id", roomId)
      .eq("equipment_id", equipmentId)

    if (error) {
      console.error("Error removing equipment from room:", error)
      throw new Error("Failed to remove equipment from room")
    }

    return true
  } catch (error) {
    console.error("Error in removeEquipmentFromRoom:", error)
    throw error
  }
}
