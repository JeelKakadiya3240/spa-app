import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const include_inactive = searchParams.get("include_inactive") === "true"

    let query = supabase
      .from("equipment")
      .select(`
        id,
        name,
        description,
        category,
        is_active,
        created_at,
        updated_at,
        room_equipment(
          id,
          room_id,
          quantity,
          room:rooms(
            id,
            name,
            location_id,
            location:locations(
              id,
              name,
              slug
            )
          )
        )
      `)
      .order("category")
      .order("name")

    if (!include_inactive) {
      query = query.eq("is_active", true)
    }

    if (category) {
      query = query.eq("category", category)
    }

    const { data: equipment, error } = await query

    if (error) {
      console.error("Error fetching equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    // Process equipment to include usage statistics
    const processedEquipment = (equipment || []).map((item) => {
      const roomAssignments = item.room_equipment || []
      const totalQuantity = roomAssignments.reduce((sum, assignment) => sum + assignment.quantity, 0)
      const roomsUsing = roomAssignments.length
      const locationsUsing = new Set(
        roomAssignments.map((assignment) => assignment.room?.location?.name).filter(Boolean),
      ).size

      return {
        id: item.id,
        name: item.name,
        description: item.description,
        category: item.category,
        is_active: item.is_active,
        total_quantity: totalQuantity,
        rooms_using: roomsUsing,
        locations_using: locationsUsing,
        room_assignments: roomAssignments.map((assignment) => ({
          room_id: assignment.room_id,
          room_name: assignment.room?.name,
          location_name: assignment.room?.location?.name,
          quantity: assignment.quantity,
        })),
        created_at: item.created_at,
        updated_at: item.updated_at,
      }
    })

    // Group by category
    const equipmentByCategory = processedEquipment.reduce(
      (acc, item) => {
        const categoryName = item.category || "Uncategorized"
        if (!acc[categoryName]) {
          acc[categoryName] = []
        }
        acc[categoryName].push(item)
        return acc
      },
      {} as Record<string, any[]>,
    )

    // Get unique categories
    const categories = Array.from(new Set(processedEquipment.map((item) => item.category).filter(Boolean)))

    return NextResponse.json({
      success: true,
      equipment: processedEquipment,
      equipment_by_category: equipmentByCategory,
      categories,
      total_count: processedEquipment.length,
      total_quantity_across_all_equipment: processedEquipment.reduce((sum, item) => sum + item.total_quantity, 0),
      filters_applied: {
        category,
        include_inactive,
      },
    })
  } catch (error) {
    console.error("Equipment API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, category } = body

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
        },
        { status: 400 },
      )
    }

    const { data: equipment, error } = await supabase
      .from("equipment")
      .insert({
        name,
        description,
        category: category || "General",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        equipment,
        message: "Equipment created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Create equipment error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, category, is_active } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: equipment, error } = await supabase
      .from("equipment")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      equipment,
      message: "Equipment updated successfully",
    })
  } catch (error) {
    console.error("Update equipment error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
        },
        { status: 400 },
      )
    }

    // Soft delete by setting is_active to false
    const { data: equipment, error } = await supabase
      .from("equipment")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting equipment:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to delete equipment",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      equipment,
      message: "Equipment deleted successfully",
    })
  } catch (error) {
    console.error("Delete equipment error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
