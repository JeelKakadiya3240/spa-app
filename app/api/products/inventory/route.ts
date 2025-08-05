import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const productId = searchParams.get("productId")

    const supabase = createClient()

    let query = supabase.from("product_inventory").select(`
        *,
        products (
          id,
          name,
          sku,
          brand,
          size_volume,
          unit,
          base_retail_price,
          product_categories (
            name,
            color
          )
        ),
        locations (
          id,
          name,
          slug
        )
      `)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (productId) {
      query = query.eq("product_id", productId)
    }

    const { data: inventory, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching inventory:", error)
      return NextResponse.json({ error: "Failed to fetch inventory" }, { status: 500 })
    }

    // Transform data to match frontend expectations
    const transformedInventory = inventory?.map((item) => ({
      id: item.id,
      product_id: item.product_id,
      location_id: item.location_id,
      current_stock: item.current_stock,
      reorder_level: item.reorder_level,
      unit_cost: item.unit_cost,
      location_price: item.location_price,
      product: item.products,
      location: item.locations,
      stock_status:
        item.current_stock === 0 ? "out_of_stock" : item.current_stock <= item.reorder_level ? "low_stock" : "in_stock",
    }))

    return NextResponse.json(transformedInventory)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { product_id, location_id, adjustment_type, quantity, reason, notes } = body

    const supabase = createClient()

    // Get current inventory
    const { data: currentInventory, error: fetchError } = await supabase
      .from("product_inventory")
      .select("current_stock")
      .eq("product_id", product_id)
      .eq("location_id", location_id)
      .single()

    if (fetchError) {
      console.error("Error fetching current inventory:", fetchError)
      return NextResponse.json({ error: "Failed to fetch current inventory" }, { status: 500 })
    }

    let newStock = currentInventory.current_stock
    let quantityChange = 0

    switch (adjustment_type) {
      case "increase":
        newStock += quantity
        quantityChange = quantity
        break
      case "decrease":
        newStock = Math.max(0, newStock - quantity)
        quantityChange = -quantity
        break
      case "set":
        quantityChange = quantity - newStock
        newStock = quantity
        break
      default:
        return NextResponse.json({ error: "Invalid adjustment type" }, { status: 400 })
    }

    // Update inventory
    const { error: updateError } = await supabase
      .from("product_inventory")
      .update({
        current_stock: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("product_id", product_id)
      .eq("location_id", location_id)

    if (updateError) {
      console.error("Error updating inventory:", updateError)
      return NextResponse.json({ error: "Failed to update inventory" }, { status: 500 })
    }

    // Log transaction
    try {
      await supabase.from("product_transactions").insert([
        {
          product_id,
          location_id,
          transaction_type: "adjustment",
          quantity_change: quantityChange,
          quantity_after: newStock,
          reason: reason || adjustment_type,
          notes: notes || "",
          created_at: new Date().toISOString(),
        },
      ])
    } catch (logError) {
      console.warn("Failed to log transaction:", logError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      new_stock: newStock,
      quantity_change: quantityChange,
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, reorder_level, unit_cost, location_price } = body

    const supabase = createClient()

    const { data: inventory, error } = await supabase
      .from("product_inventory")
      .update({
        reorder_level,
        unit_cost,
        location_price,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating inventory settings:", error)
      return NextResponse.json({ error: "Failed to update inventory settings" }, { status: 500 })
    }

    return NextResponse.json(inventory)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
