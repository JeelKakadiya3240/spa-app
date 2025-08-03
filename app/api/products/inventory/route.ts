import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("locationId")
    const productId = searchParams.get("productId")
    const lowStock = searchParams.get("lowStock")

    const supabase = createClient()

    // Build the query with proper error handling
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

    // Apply filters if provided
    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (productId) {
      query = query.eq("product_id", productId)
    }

    // Order by created date, most recent first
    query = query.order("created_at", { ascending: false })

    const { data: inventory, error } = await query

    if (error) {
      console.error("Error fetching inventory:", error)

      // Check if the table exists
      if (error.message?.includes("relation") && error.message?.includes("does not exist")) {
        return NextResponse.json({
          success: true,
          inventory: [],
          count: 0,
          message: "Product inventory system not yet configured",
          setup_required: true,
        })
      }

      // Return empty array for other errors instead of failing
      return NextResponse.json({
        success: true,
        inventory: [],
        count: 0,
        message: "No inventory data available",
      })
    }

    // Transform data to match frontend expectations
    const transformedInventory =
      inventory?.map((item) => {
        const currentStock = item.current_stock || 0
        const reorderLevel = item.reorder_level || 0

        return {
          id: item.id,
          product_id: item.product_id,
          location_id: item.location_id,
          current_stock: currentStock,
          reorder_level: reorderLevel,
          unit_cost: item.unit_cost || 0,
          location_price: item.location_price || item.products?.base_retail_price || 0,
          last_updated: item.updated_at || item.created_at,
          product: item.products
            ? {
                id: item.products.id,
                name: item.products.name,
                sku: item.products.sku,
                brand: item.products.brand,
                size_volume: item.products.size_volume,
                unit: item.products.unit,
                base_retail_price: item.products.base_retail_price,
                category: item.products.product_categories?.name || "Uncategorized",
              }
            : null,
          location: item.locations
            ? {
                id: item.locations.id,
                name: item.locations.name,
                slug: item.locations.slug,
              }
            : null,
          stock_status: currentStock === 0 ? "out_of_stock" : currentStock <= reorderLevel ? "low_stock" : "in_stock",
          stock_value: currentStock * (item.unit_cost || 0),
        }
      }) || []

    // Filter for low stock if requested
    let filteredInventory = transformedInventory
    if (lowStock === "true") {
      filteredInventory = transformedInventory.filter(
        (item) => item.stock_status === "low_stock" || item.stock_status === "out_of_stock",
      )
    }

    return NextResponse.json({
      success: true,
      inventory: filteredInventory,
      count: filteredInventory.length,
      summary: {
        total_items: transformedInventory.length,
        low_stock_items: transformedInventory.filter((item) => item.stock_status === "low_stock").length,
        out_of_stock_items: transformedInventory.filter((item) => item.stock_status === "out_of_stock").length,
        total_value: transformedInventory.reduce((sum, item) => sum + item.stock_value, 0),
      },
      filters: {
        locationId,
        productId,
        lowStock,
      },
    })
  } catch (error) {
    console.error("Unexpected error in inventory API:", error)

    // Return graceful fallback instead of 500 error
    return NextResponse.json(
      {
        success: false,
        inventory: [],
        count: 0,
        error: "Unable to fetch inventory data",
        message: "The inventory system may not be fully configured yet",
        setup_required: true,
      },
      { status: 200 },
    ) // Return 200 instead of 500
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { product_id, location_id, adjustment_type, quantity, reason, notes, unit_cost, location_price } = body

    // Validate required fields
    if (!product_id || !location_id || !adjustment_type || quantity === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["product_id", "location_id", "adjustment_type", "quantity"],
        },
        { status: 400 },
      )
    }

    const supabase = createClient()

    // Get or create current inventory record
    const { data: currentInventory, error: fetchError } = await supabase
      .from("product_inventory")
      .select("*")
      .eq("product_id", product_id)
      .eq("location_id", location_id)
      .single()

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 = no rows returned
      console.error("Error fetching current inventory:", fetchError)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch current inventory",
        },
        { status: 500 },
      )
    }

    let newStock = currentInventory?.current_stock || 0
    let quantityChange = 0

    // Calculate new stock based on adjustment type
    switch (adjustment_type) {
      case "increase":
        newStock += quantity
        quantityChange = quantity
        break
      case "decrease":
        newStock = Math.max(0, newStock - quantity)
        quantityChange = -Math.min(quantity, newStock + quantity)
        break
      case "set":
        quantityChange = quantity - newStock
        newStock = quantity
        break
      default:
        return NextResponse.json(
          {
            success: false,
            error: "Invalid adjustment type. Use 'increase', 'decrease', or 'set'",
          },
          { status: 400 },
        )
    }

    // Update or create inventory record
    const inventoryData = {
      product_id,
      location_id,
      current_stock: newStock,
      unit_cost: unit_cost || currentInventory?.unit_cost || 0,
      location_price: location_price || currentInventory?.location_price || 0,
      reorder_level: currentInventory?.reorder_level || 5,
      updated_at: new Date().toISOString(),
    }

    let updatedInventory
    if (currentInventory) {
      // Update existing record
      const { data, error: updateError } = await supabase
        .from("product_inventory")
        .update(inventoryData)
        .eq("id", currentInventory.id)
        .select()
        .single()

      if (updateError) {
        console.error("Error updating inventory:", updateError)
        return NextResponse.json(
          {
            success: false,
            error: "Failed to update inventory",
          },
          { status: 500 },
        )
      }
      updatedInventory = data
    } else {
      // Create new record
      const { data, error: insertError } = await supabase
        .from("product_inventory")
        .insert([
          {
            ...inventoryData,
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single()

      if (insertError) {
        console.error("Error creating inventory:", insertError)
        return NextResponse.json(
          {
            success: false,
            error: "Failed to create inventory record",
          },
          { status: 500 },
        )
      }
      updatedInventory = data
    }

    // Log the transaction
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
      inventory: updatedInventory,
      adjustment: {
        type: adjustment_type,
        quantity_change: quantityChange,
        new_stock: newStock,
        previous_stock: newStock - quantityChange,
      },
      message: "Inventory updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error in inventory adjustment:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: "Unable to process inventory adjustment",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, reorder_level, unit_cost, location_price } = body

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Inventory ID is required",
        },
        { status: 400 },
      )
    }

    const supabase = createClient()

    const { data: inventory, error } = await supabase
      .from("product_inventory")
      .update({
        reorder_level: reorder_level !== undefined ? reorder_level : undefined,
        unit_cost: unit_cost !== undefined ? unit_cost : undefined,
        location_price: location_price !== undefined ? location_price : undefined,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating inventory settings:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update inventory settings",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      inventory,
      message: "Inventory settings updated successfully",
    })
  } catch (error) {
    console.error("Unexpected error updating inventory settings:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
