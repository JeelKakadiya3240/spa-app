import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const locationId = searchParams.get("location_id")
  const isActive = searchParams.get("active") === "true"

  let query = prisma.room.findMany()

  // Add active filter
  if (isActive) {
    query = query.where({ active: true })
  }

  // Add location_id filter
  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  const rooms = await query

  return NextResponse.json(rooms)
}
