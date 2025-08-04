import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const role = searchParams.get("role")

    const users = await prisma.user.findMany({
      where: {
        ...(locationId && { location_id: locationId }),
        ...(role && { role: role }),
        is_active: true,
      },
      select: {
        id: true,
        email: true,
        full_name: true,
        phone: true,
        role: true,
        location_id: true,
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
