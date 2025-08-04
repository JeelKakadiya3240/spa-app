import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const role = searchParams.get("role")
    const active = searchParams.get("active")

    const where: any = {}

    if (locationId) {
      where.location_id = locationId
    }

    if (role) {
      where.role = role
    }

    if (active !== null) {
      where.is_active = active === "true"
    }

    const users = await prisma.user.findMany({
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
        full_name: "asc",
      },
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const user = await prisma.user.create({
      data: {
        email: body.email,
        full_name: body.full_name,
        phone: body.phone,
        role: body.role || "staff",
        location_id: body.location_id,
        is_active: body.is_active ?? true,
      },
      include: {
        location: true,
      },
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
}
