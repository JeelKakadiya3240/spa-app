import type { NextApiRequest, NextApiResponse } from "next"
import { supabase } from "@/lib/supabase"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    const { role, locationId } = req.query
    let query = supabase.from("users")

    // Add role filter
    if (role) {
      query = query.eq("role", role)
    }

    // Add location_id filter
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data, error } = await query.select()

    if (error) {
      return res.status(500).json({ error: error.message })
    }

    return res.status(200).json(data)
  }

  // Handle other HTTP methods
  res.setHeader("Allow", ["GET"])
  res.status(405).end(`Method ${req.method} Not Allowed`)
}
