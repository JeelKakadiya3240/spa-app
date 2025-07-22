import { type NextRequest, NextResponse } from "next/server"
import {
  getProducts,
  createProduct,
  bulkUpdateProducts,
  bulkDeleteProducts,
  type CreateProductData,
  type ProductFilters,
} from "@/lib/products"

// GET /api/products - Fetch products with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const filters: ProductFilters = {
      search: searchParams.get("search") || undefined,
      category_id: searchParams.get("category_id") || undefined,
      brand: searchParams.get("brand") || undefined,
      is_active: searchParams.get("is_active") ? searchParams.get("is_active") === "true" : undefined,
      price_min: searchParams.get("price_min") ? Number.parseFloat(searchParams.get("price_min")!) : undefined,
      price_max: searchParams.get("price_max") ? Number.parseFloat(searchParams.get("price_max")!) : undefined,
      in_stock_only: searchParams.get("in_stock_only") === "true",
      page: searchParams.get("page") ? Number.parseInt(searchParams.get("page")!) : 1,
      limit: searchParams.get("limit") ? Number.parseInt(searchParams.get("limit")!) : 25,
    }

    // Validate pagination parameters
    if (filters.page && (filters.page < 1 || filters.page > 1000)) {
      return NextResponse.json({ success: false, error: "Page must be between 1 and 1000" }, { status: 400 })
    }

    if (filters.limit && (filters.limit < 1 || filters.limit > 100)) {
      return NextResponse.json({ success: false, error: "Limit must be between 1 and 100" }, { status: 400 })
    }

    // Validate price filters
    if (filters.price_min && filters.price_min < 0) {
      return NextResponse.json({ success: false, error: "Minimum price cannot be negative" }, { status: 400 })
    }

    if (filters.price_max && filters.price_max < 0) {
      return NextResponse.json({ success: false, error: "Maximum price cannot be negative" }, { status: 400 })
    }

    if (filters.price_min && filters.price_max && filters.price_min > filters.price_max) {
      return NextResponse.json(
        { success: false, error: "Minimum price cannot be greater than maximum price" },
        { status: 400 },
      )
    }

    const result = await getProducts(filters)

    if (result.error) {
      return NextResponse.json({
        success: false,
        error: result.error.message || "Failed to fetch products",
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: {
        products: result.data || [],
        total: result.total || 0,
        totalPages: result.totalPages || 1,
        currentPage: filters.page || 1,
        limit: filters.limit || 25
      }
    })
  } catch (error) {
    console.error("GET /api/products error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch products",
      },
      { status: 500 },
    )
  }
}

// POST /api/products - Create a new product
export async function POST(request: NextRequest) {
  console.log("🎯 POST /api/products - Route called")

  // Test environment variables
  console.log("🔍 Environment check:", {
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Set" : "❌ Missing",
    SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? "✅ Set" : "❌ Missing"
  })

  try {
    console.log("🎯 Parsing request body...")
    const body = await request.json()
    console.log("🎯 POST /api/products - Received data:", body)

    console.log("🎯 Testing createProduct import...")
    if (typeof createProduct !== 'function') {
      throw new Error("createProduct is not a function")
    }

    // Validate required fields
    if (!body.name || typeof body.name !== "string") {
      console.error("❌ Validation failed: Product name is required")
      return NextResponse.json(
        { success: false, error: "Product name is required and must be a string" },
        { status: 400 },
      )
    }

    if (!body.sku || typeof body.sku !== "string") {
      return NextResponse.json({ success: false, error: "SKU is required and must be a string" }, { status: 400 })
    }

    if (body.base_retail_price === undefined || typeof body.base_retail_price !== "number") {
      return NextResponse.json(
        { success: false, error: "Base retail price is required and must be a number" },
        { status: 400 },
      )
    }

    if (!body.unit || typeof body.unit !== "string") {
      return NextResponse.json({ success: false, error: "Unit is required and must be a string" }, { status: 400 })
    }

    // Validate optional fields
    if (body.description && typeof body.description !== "string") {
      return NextResponse.json({ success: false, error: "Description must be a string" }, { status: 400 })
    }

    if (body.brand && typeof body.brand !== "string") {
      return NextResponse.json({ success: false, error: "Brand must be a string" }, { status: 400 })
    }

    if (body.size_volume && typeof body.size_volume !== "string") {
      return NextResponse.json({ success: false, error: "Size/volume must be a string" }, { status: 400 })
    }

    if (body.is_taxable !== undefined && typeof body.is_taxable !== "boolean") {
      return NextResponse.json({ success: false, error: "is_taxable must be a boolean" }, { status: 400 })
    }

    if (body.is_active !== undefined && typeof body.is_active !== "boolean") {
      return NextResponse.json({ success: false, error: "is_active must be a boolean" }, { status: 400 })
    }

    // Validate location_inventory if provided
    if (body.location_inventory) {
      if (!Array.isArray(body.location_inventory)) {
        return NextResponse.json({ success: false, error: "location_inventory must be an array" }, { status: 400 })
      }

      for (const inv of body.location_inventory) {
        if (!inv.location_id || typeof inv.location_id !== "string") {
          return NextResponse.json(
            { success: false, error: "Each inventory item must have a valid location_id" },
            { status: 400 },
          )
        }

        if (typeof inv.initial_stock !== "number" || inv.initial_stock < 0) {
          return NextResponse.json(
            { success: false, error: "Initial stock must be a non-negative number" },
            { status: 400 },
          )
        }

        if (typeof inv.reorder_level !== "number" || inv.reorder_level < 0) {
          return NextResponse.json(
            { success: false, error: "Reorder level must be a non-negative number" },
            { status: 400 },
          )
        }

        if (typeof inv.location_price !== "number" || inv.location_price < 0) {
          return NextResponse.json(
            { success: false, error: "Location price must be a non-negative number" },
            { status: 400 },
          )
        }
      }
    }

    const productData: CreateProductData = {
      name: body.name,
      description: body.description,
      sku: body.sku,
      category_id: body.category_id,
      base_retail_price: body.base_retail_price,
      brand: body.brand,
      size_volume: body.size_volume,
      unit: body.unit,
      is_taxable: body.is_taxable,
      is_active: body.is_active,
      location_inventory: body.location_inventory,
    }

    console.log("📝 Creating product with validated data:", productData)
    const product = await createProduct(productData)
    console.log("🎉 Product creation result:", product)

    if (product.error) {
      console.error("❌ Product creation failed:", product.error)

      // Handle specific error types
      if (product.error.code === '23505') {
        // Duplicate key violation (e.g., SKU already exists)
        return NextResponse.json(
          {
            success: false,
            error: "A product with this SKU already exists. Please use a different SKU.",
            errorCode: "DUPLICATE_SKU"
          },
          { status: 400 },
        )
      }

      if (product.error.code === '42501') {
        // RLS policy violation
        return NextResponse.json(
          {
            success: false,
            error: "Permission denied. Please check your access rights.",
            errorCode: "PERMISSION_DENIED"
          },
          { status: 403 },
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: product.error.message || "Failed to create product",
          errorCode: product.error.code || "UNKNOWN_ERROR"
        },
        { status: 500 },
      )
    }

    console.log("✅ Product created successfully:", product.data)
    return NextResponse.json(
      {
        success: true,
        data: product,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("💥 POST /api/products error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to create product",
      },
      { status: 500 },
    )
  }
}

// PATCH /api/products - Bulk operations
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.action || typeof body.action !== "string") {
      return NextResponse.json({ success: false, error: "Action is required and must be a string" }, { status: 400 })
    }

    if (!body.ids || !Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json(
        { success: false, error: "IDs array is required and must not be empty" },
        { status: 400 },
      )
    }

    // Validate IDs are strings
    for (const id of body.ids) {
      if (typeof id !== "string") {
        return NextResponse.json({ success: false, error: "All IDs must be strings" }, { status: 400 })
      }
    }

    let result

    switch (body.action) {
      case "delete":
        result = await bulkDeleteProducts(body.ids)
        break

      case "activate":
        result = await bulkUpdateProducts(body.ids, { is_active: true })
        break

      case "deactivate":
        result = await bulkUpdateProducts(body.ids, { is_active: false })
        break

      case "update":
        if (!body.updateData || typeof body.updateData !== "object") {
          return NextResponse.json(
            { success: false, error: "updateData is required for update action" },
            { status: 400 },
          )
        }
        result = await bulkUpdateProducts(body.ids, body.updateData)
        break

      default:
        return NextResponse.json(
          { success: false, error: "Invalid action. Supported actions: delete, activate, deactivate, update" },
          { status: 400 },
        )
    }

    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error("PATCH /api/products error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to perform bulk operation",
      },
      { status: 500 },
    )
  }
}
