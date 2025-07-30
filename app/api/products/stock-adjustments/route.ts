import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const productId = searchParams.get("productId")
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    const supabase = createClient()

    let query = supabase.from("product_transactions").select(`
        *,
        products (
          name,
          sku
        ),
        locations (
          name
        )
      `)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (productId) {
      query = query.eq("product_id", productId)
    }

    const { data: transactions, error } = await query.order("created_at", { ascending: false }).limit(limit)

    if (error) {
      console.error("Error fetching transactions:", error)
      return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 })
    }

    return NextResponse.json(transactions)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supabase = createClient()

    const { data: transaction, error } = await supabase
      .from("product_transactions")
      .insert([
        {
          ...body,
          created_at: new Date().toISOString(),
        },
      ])
      .select(`
        *,
        products (
          name,
          sku
        ),
        locations (
          name
        )
      `)
      .single()

    if (error) {
      console.error("Error creating transaction:", error)
      return NextResponse.json({ error: "Failed to create transaction" }, { status: 500 })
    }

    return NextResponse.json(transaction)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
