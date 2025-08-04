import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const active = searchParams.get("active")

    const where: any = {}

    if (locationId) {
      where.location_id = locationId
    }

    if (active !== null) {
      where.is_active = active === "true"
    }

    const rooms = await prisma.room.findMany({
      where,
      include: {
        location: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    })

    return NextResponse.json(rooms)
  } catch (error) {
    console.error("Error fetching rooms:", error)
    return NextResponse.json({ error: "Failed to fetch rooms" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const room = await prisma.room.create({
      data: {
        name: body.name,
        room_type: body.room_type,
        capacity: body.capacity || 1,
        location_id: body.location_id,
        is_active: body.is_active ?? true,
      },
      include: {
        location: true,
      },
    })

    return NextResponse.json(room, { status: 201 })
  } catch (error) {
    console.error("Error creating room:", error)
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 })
  }
}
