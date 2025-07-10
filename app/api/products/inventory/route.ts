import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get("product_id")

    let query = supabase
      .from("product_inventory")
      .select(`
        *,
        product:products(id, name, sku),
        location:locations(id, name, slug)
      `)
      .order("location_id")

    if (productId) {
      query = query.eq("product_id", productId)
    }

    const { data: inventory, error } = await query

    if (error) {
      console.error("Error fetching inventory:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, inventory })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const body = await request.json()

    const { product_id, location_id, adjustment_type, quantity, reason, notes } = body

    // Validate required fields
    if (!product_id || !location_id || !adjustment_type || quantity === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Get current inventory
    const { data: currentInventory, error: fetchError } = await supabase
      .from("product_inventory")
      .select("*")
      .eq("product_id", product_id)
      .eq("location_id", location_id)
      .single()

    if (fetchError) {
      console.error("Error fetching current inventory:", fetchError)
      return NextResponse.json({ error: fetchError.message }, { status: 500 })
    }

    let newQuantity: number
    const adjustmentQuantity = Number.parseInt(quantity)

    switch (adjustment_type) {
      case "increase":
        newQuantity = currentInventory.quantity_on_hand + adjustmentQuantity
        break
      case "decrease":
        newQuantity = Math.max(0, currentInventory.quantity_on_hand - adjustmentQuantity)
        break
      case "set":
        newQuantity = adjustmentQuantity
        break
      default:
        return NextResponse.json({ error: "Invalid adjustment type" }, { status: 400 })
    }

    // Update inventory
    const { error: updateError } = await supabase
      .from("product_inventory")
      .update({
        quantity_on_hand: newQuantity,
        quantity_available: newQuantity - currentInventory.quantity_reserved,
        updated_at: new Date().toISOString(),
      })
      .eq("product_id", product_id)
      .eq("location_id", location_id)

    if (updateError) {
      console.error("Error updating inventory:", updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // Log the adjustment
    const { error: logError } = await supabase.from("stock_adjustments").insert({
      product_id,
      location_id,
      adjustment_type,
      quantity_before: currentInventory.quantity_on_hand,
      quantity_after: newQuantity,
      quantity_changed: newQuantity - currentInventory.quantity_on_hand,
      reason: reason || "Manual adjustment",
      notes,
    })

    if (logError) {
      console.error("Error logging adjustment:", logError)
      // Don't fail the operation, just log the error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
