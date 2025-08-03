import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const productId = searchParams.get("productId")
    const lowStock = searchParams.get("lowStock")
    const category = searchParams.get("category")

    // First check if the inventory table exists
    const { data: tableCheck, error: tableError } = await supabaseAdmin.from("product_inventory").select("id").limit(1)

    if (tableError) {
      console.error("Product inventory table not found:", tableError)

      // Return empty array with success status for graceful degradation
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
        message: "Product inventory system not yet initialized",
        setup_required: true,
        error: tableError.message,
      })
    }

    let query = supabaseAdmin
      .from("product_inventory")
      .select(`
        *,
        product:products(
          id,
          name,
          description,
          price,
          category,
          sku,
          is_active
        ),
        location:locations(
          id,
          name,
          slug
        )
      `)
      .order("updated_at", { ascending: false })

    // Apply filters
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (productId) {
      query = query.eq("product_id", productId)
    }

    if (category) {
      query = query.eq("product.category", category)
    }

    const { data: inventory, error } = await query

    if (error) {
      console.error("Error fetching product inventory:", error)

      // Return empty array with success status for graceful degradation
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
        message: "No inventory data available yet",
        error: error.message,
      })
    }

    let filteredInventory = inventory || []

    // Apply low stock filter after fetching data
    if (lowStock === "true") {
      filteredInventory = filteredInventory.filter((item) => item.current_stock <= (item.minimum_stock || 0))
    }

    // Transform the data to ensure consistent structure
    const transformedInventory = filteredInventory.map((item) => ({
      ...item,
      product_name: item.product?.name || "Unknown Product",
      product_sku: item.product?.sku || "N/A",
      product_category: item.product?.category || "Uncategorized",
      location_name: item.location?.name || "Unknown Location",
      stock_status: item.current_stock <= (item.minimum_stock || 0) ? "low" : "normal",
      stock_value: (item.current_stock || 0) * (item.product?.price || 0),
    }))

    return NextResponse.json({
      success: true,
      data: transformedInventory,
      count: transformedInventory.length,
      summary: {
        total_items: transformedInventory.length,
        low_stock_items: transformedInventory.filter((item) => item.stock_status === "low").length,
        total_value: transformedInventory.reduce((sum, item) => sum + item.stock_value, 0),
        locations: [...new Set(transformedInventory.map((item) => item.location_name))],
      },
      filters: {
        locationId,
        productId,
        lowStock,
        category,
      },
    })
  } catch (error) {
    console.error("Unexpected error in product inventory API:", error)

    // Return empty array with success status for graceful degradation
    return NextResponse.json({
      success: true,
      data: [],
      count: 0,
      message: "Product inventory system is initializing",
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    const requiredFields = ["product_id", "location_id", "current_stock"]
    const missingFields = requiredFields.filter((field) => body[field] === undefined || body[field] === null)

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          missing: missingFields,
          success: false,
        },
        { status: 400 },
      )
    }

    const inventoryData = {
      product_id: body.product_id,
      location_id: body.location_id,
      current_stock: body.current_stock,
      minimum_stock: body.minimum_stock || 0,
      maximum_stock: body.maximum_stock || null,
      reorder_point: body.reorder_point || body.minimum_stock || 0,
      cost_per_unit: body.cost_per_unit || 0,
      last_restocked: body.last_restocked || new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: inventory, error } = await supabaseAdmin
      .from("product_inventory")
      .insert([inventoryData])
      .select(`
        *,
        product:products(name, sku, category, price),
        location:locations(name)
      `)
      .single()

    if (error) {
      console.error("Error creating inventory record:", error)
      return NextResponse.json(
        {
          error: "Failed to create inventory record",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: inventory,
        message: "Inventory record created successfully",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating inventory record:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Inventory record ID is required", success: false }, { status: 400 })
    }

    const inventoryData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    const { data: inventory, error } = await supabaseAdmin
      .from("product_inventory")
      .update(inventoryData)
      .eq("id", id)
      .select(`
        *,
        product:products(name, sku, category, price),
        location:locations(name)
      `)
      .single()

    if (error) {
      console.error("Error updating inventory record:", error)
      return NextResponse.json(
        {
          error: "Failed to update inventory record",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: inventory,
      message: "Inventory record updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error updating inventory record:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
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
      return NextResponse.json({ error: "Inventory record ID is required", success: false }, { status: 400 })
    }

    const { data: inventory, error } = await supabaseAdmin
      .from("product_inventory")
      .delete()
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting inventory record:", error)
      return NextResponse.json(
        {
          error: "Failed to delete inventory record",
          details: error.message,
          success: false,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: inventory,
      message: "Inventory record deleted successfully",
    })
  } catch (error) {
    console.error("Unexpected error deleting inventory record:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        success: false,
      },
      { status: 500 },
    )
  }
}
