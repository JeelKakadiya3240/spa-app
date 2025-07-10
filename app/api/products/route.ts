import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const categoryId = searchParams.get("category_id")
    const search = searchParams.get("search")

    let query = supabase
      .from("products")
      .select(`
        *,
        product_categories(id, name, color)
      `)
      .eq("is_active", true)

    if (categoryId) {
      query = query.eq("category_id", categoryId)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,sku.ilike.%${search}%`)
    }

    const { data: products, error } = await query.order("name")

    if (error) {
      console.error("Error fetching products:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // If location filter is specified, also get inventory
    if (locationId && products) {
      const { data: inventory } = await supabase
        .from("product_inventory")
        .select("*")
        .eq("location_id", locationId)
        .in(
          "product_id",
          products.map((p) => p.id),
        )

      // Add inventory data to products
      const productsWithInventory = products.map((product) => ({
        ...product,
        inventory: inventory?.find((inv) => inv.product_id === product.id),
      }))

      return NextResponse.json({ success: true, products: productsWithInventory })
    }

    return NextResponse.json({ success: true, products })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const body = await request.json()

    const {
      name,
      description,
      sku,
      category_id,
      base_retail_price,
      brand,
      size_volume,
      unit,
      is_taxable,
      requires_prescription,
      location_inventory,
    } = body

    // Validate required fields
    if (!name || !sku || !base_retail_price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create the product
    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        name,
        description,
        sku,
        category_id,
        base_retail_price,
        brand,
        size_volume,
        unit: unit || "each",
        is_taxable: is_taxable ?? true,
        requires_prescription: requires_prescription ?? false,
        is_active: true,
      })
      .select()
      .single()

    if (productError) {
      console.error("Error creating product:", productError)
      return NextResponse.json({ error: productError.message }, { status: 500 })
    }

    // Create inventory records if provided
    if (location_inventory && location_inventory.length > 0) {
      const inventoryRecords = location_inventory.map((inv: any) => ({
        product_id: product.id,
        location_id: inv.location_id,
        current_stock: inv.current_stock || 0,
        reorder_level: inv.reorder_level || 0,
        unit_cost: inv.unit_cost || 0,
        location_price: inv.location_price || base_retail_price,
      }))

      const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryRecords)

      if (inventoryError) {
        console.error("Error creating inventory records:", inventoryError)
        // Don't fail the whole operation, just log the error
      }
    }

    return NextResponse.json({ success: true, product })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = createClient()
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 })
    }

    const { data: product, error } = await supabase
      .from("products")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating product:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, product })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 })
    }

    const { error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting product:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
