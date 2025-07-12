import { createClient } from "./supabase"

export interface ProductCategory {
  id: string
  name: string
  description?: string
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
  product_count?: number
}

export interface Product {
  id: string
  name: string
  description?: string
  sku: string
  category_id?: string
  base_retail_price: number
  brand?: string
  size_volume?: string
  unit: string
  is_taxable: boolean
  is_active: boolean
  created_at: string
  updated_at: string
  product_categories?: ProductCategory
  product_inventory?: ProductInventory[]
}

export interface ProductInventory {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  unit_cost?: number
  location_price?: number
  last_restocked?: string
  created_at: string
  updated_at: string
  products?: Product
  locations?: {
    id: string
    name: string
    slug: string
  }
}

export interface ProductLocationPricing {
  id: string
  product_id: string
  location_id: string
  price: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductTransaction {
  id: string
  product_id: string
  location_id: string
  transaction_type: "add" | "subtract" | "set" | "sale" | "return" | "adjustment"
  quantity_change: number
  quantity_after: number
  reason?: string
  notes?: string
  user_id?: string
  created_at: string
}

export interface CreateProductData {
  name: string
  description?: string
  sku: string
  category_id?: string
  base_retail_price: number
  brand?: string
  size_volume?: string
  unit: string
  is_taxable?: boolean
  is_active?: boolean
  location_inventory?: Array<{
    location_id: string
    initial_stock: number
    reorder_level: number
    location_price: number
  }>
}

export interface UpdateProductData {
  name?: string
  description?: string
  sku?: string
  category_id?: string
  base_retail_price?: number
  brand?: string
  size_volume?: string
  unit?: string
  is_taxable?: boolean
  is_active?: boolean
}

export interface ProductFilters {
  search?: string
  category_id?: string
  brand?: string
  is_active?: boolean
  price_min?: number
  price_max?: number
  in_stock_only?: boolean
  page?: number
  limit?: number
}

// Validation functions
export const validateProductData = (data: CreateProductData | UpdateProductData) => {
  const errors: Record<string, string> = {}

  if ("name" in data && (!data.name || data.name.trim().length === 0)) {
    errors.name = "Product name is required"
  }

  if ("name" in data && data.name && data.name.trim().length > 255) {
    errors.name = "Product name must be less than 255 characters"
  }

  if ("sku" in data && (!data.sku || data.sku.trim().length === 0)) {
    errors.sku = "SKU is required"
  }

  if ("sku" in data && data.sku && data.sku.trim().length > 100) {
    errors.sku = "SKU must be less than 100 characters"
  }

  if ("base_retail_price" in data && (data.base_retail_price === undefined || data.base_retail_price < 0)) {
    errors.base_retail_price = "Valid price is required (must be 0 or greater)"
  }

  if ("base_retail_price" in data && data.base_retail_price && data.base_retail_price > 999999.99) {
    errors.base_retail_price = "Price cannot exceed $999,999.99"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

// Sanitize input data
export const sanitizeProductData = (data: CreateProductData | UpdateProductData) => {
  const sanitized = { ...data }

  if ("name" in sanitized && sanitized.name) {
    sanitized.name = sanitized.name.trim()
  }

  if ("description" in sanitized && sanitized.description) {
    sanitized.description = sanitized.description.trim() || undefined
  }

  if ("sku" in sanitized && sanitized.sku) {
    sanitized.sku = sanitized.sku.trim().toUpperCase()
  }

  if ("brand" in sanitized && sanitized.brand) {
    sanitized.brand = sanitized.brand.trim() || undefined
  }

  if ("size_volume" in sanitized && sanitized.size_volume) {
    sanitized.size_volume = sanitized.size_volume.trim() || undefined
  }

  return sanitized
}

// Create a new product
export async function createProduct(productData: CreateProductData) {
  try {
    const supabase = createClient()

    // Validate input data
    const validation = validateProductData(productData)
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${Object.values(validation.errors).join(", ")}`)
    }

    // Sanitize input
    const sanitizedData = sanitizeProductData(productData)

    // Check if SKU already exists
    const { data: existingSku, error: skuError } = await supabase
      .from("products")
      .select("id")
      .eq("sku", sanitizedData.sku)
      .single()

    if (skuError && skuError.code !== "PGRST116") {
      throw new Error("Failed to check SKU uniqueness")
    }

    if (existingSku) {
      throw new Error("A product with this SKU already exists")
    }

    // Prepare product data for insertion
    const { location_inventory, ...productInsertData } = sanitizedData

    // Set defaults
    productInsertData.is_taxable = productInsertData.is_taxable ?? true
    productInsertData.is_active = productInsertData.is_active ?? true
    productInsertData.unit = productInsertData.unit || "each"

    // Insert product
    const { data: product, error: productError } = await supabase
      .from("products")
      .insert(productInsertData)
      .select()
      .single()

    if (productError) {
      throw new Error(`Failed to create product: ${productError.message}`)
    }

    // Insert inventory records if provided
    if (location_inventory && location_inventory.length > 0) {
      const inventoryData = location_inventory.map((inv) => ({
        product_id: product.id,
        location_id: inv.location_id,
        current_stock: inv.initial_stock,
        reorder_level: inv.reorder_level,
        location_price: inv.location_price,
        unit_cost: 0, // Default value
      }))

      const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryData)

      if (inventoryError) {
        // Rollback product creation
        await supabase.from("products").delete().eq("id", product.id)
        throw new Error(`Failed to create inventory records: ${inventoryError.message}`)
      }
    }

    return product
  } catch (error) {
    console.error("Error creating product:", error)
    throw error
  }
}

// Get a single product by ID
export async function getProduct(id: string) {
  try {
    const supabase = createClient()

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      throw new Error("Invalid product ID format")
    }

    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        product_categories (
          id,
          name,
          color
        ),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          locations (
            id,
            name,
            slug
          )
        )
      `)
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        throw new Error("Product not found")
      }
      throw new Error(`Failed to fetch product: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error fetching product:", error)
    throw error
  }
}

// Get products with filtering and pagination
export async function getProducts(filters: ProductFilters = {}) {
  try {
    const supabase = createClient()

    let query = supabase.from("products").select(
      `
        *,
        product_categories (
          id,
          name,
          color
        ),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          locations (
            id,
            name,
            slug
          )
        )
      `,
      { count: "exact" },
    )

    // Apply filters
    if (filters.search) {
      query = query.or(
        `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%,sku.ilike.%${filters.search}%,brand.ilike.%${filters.search}%`,
      )
    }

    if (filters.category_id) {
      query = query.eq("category_id", filters.category_id)
    }

    if (filters.brand) {
      query = query.ilike("brand", `%${filters.brand}%`)
    }

    if (filters.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active)
    }

    if (filters.price_min !== undefined) {
      query = query.gte("base_retail_price", filters.price_min)
    }

    if (filters.price_max !== undefined) {
      query = query.lte("base_retail_price", filters.price_max)
    }

    // Pagination
    const page = filters.page || 1
    const limit = Math.min(filters.limit || 25, 100) // Max 100 items per page
    const offset = (page - 1) * limit

    query = query.range(offset, offset + limit - 1)

    // Order by name
    query = query.order("name")

    const { data, error, count } = await query

    if (error) {
      throw new Error(`Failed to fetch products: ${error.message}`)
    }

    // Filter by stock if requested
    let filteredData = data || []
    if (filters.in_stock_only) {
      filteredData = filteredData.filter((product) => {
        const totalStock = product.product_inventory?.reduce((sum: number, inv: any) => sum + inv.current_stock, 0) || 0
        return totalStock > 0
      })
    }

    return {
      products: filteredData,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    }
  } catch (error) {
    console.error("Error fetching products:", error)
    throw error
  }
}

// Update a product
export async function updateProduct(id: string, updateData: UpdateProductData) {
  try {
    const supabase = createClient()

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      throw new Error("Invalid product ID format")
    }

    // Validate input data
    const validation = validateProductData(updateData)
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${Object.values(validation.errors).join(", ")}`)
    }

    // Sanitize input
    const sanitizedData = sanitizeProductData(updateData)

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from("products")
      .select("id, sku")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        throw new Error("Product not found")
      }
      throw new Error(`Failed to fetch product: ${fetchError.message}`)
    }

    // Check SKU uniqueness if SKU is being updated
    if (sanitizedData.sku && sanitizedData.sku !== existingProduct.sku) {
      const { data: existingSku, error: skuError } = await supabase
        .from("products")
        .select("id")
        .eq("sku", sanitizedData.sku)
        .neq("id", id)
        .single()

      if (skuError && skuError.code !== "PGRST116") {
        throw new Error("Failed to check SKU uniqueness")
      }

      if (existingSku) {
        throw new Error("A product with this SKU already exists")
      }
    }

    // Update product
    const { data, error } = await supabase
      .from("products")
      .update({
        ...sanitizedData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(`
        *,
        product_categories (
          id,
          name,
          color
        ),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          locations (
            id,
            name,
            slug
          )
        )
      `)
      .single()

    if (error) {
      throw new Error(`Failed to update product: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error updating product:", error)
    throw error
  }
}

// Soft delete a product (set is_active to false)
export async function deleteProduct(id: string) {
  try {
    const supabase = createClient()

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      throw new Error("Invalid product ID format")
    }

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from("products")
      .select("id, name")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        throw new Error("Product not found")
      }
      throw new Error(`Failed to fetch product: ${fetchError.message}`)
    }

    // Soft delete by setting is_active to false
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to delete product: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error deleting product:", error)
    throw error
  }
}

// Hard delete a product (permanently remove from database)
export async function hardDeleteProduct(id: string) {
  try {
    const supabase = createClient()

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      throw new Error("Invalid product ID format")
    }

    // Check if product exists
    const { data: existingProduct, error: fetchError } = await supabase
      .from("products")
      .select("id, name")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        throw new Error("Product not found")
      }
      throw new Error(`Failed to fetch product: ${fetchError.message}`)
    }

    // Delete inventory records first (foreign key constraint)
    const { error: inventoryError } = await supabase.from("product_inventory").delete().eq("product_id", id)

    if (inventoryError) {
      throw new Error(`Failed to delete inventory records: ${inventoryError.message}`)
    }

    // Delete the product
    const { data, error } = await supabase.from("products").delete().eq("id", id).select().single()

    if (error) {
      throw new Error(`Failed to permanently delete product: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error permanently deleting product:", error)
    throw error
  }
}

// Bulk operations
export async function bulkUpdateProducts(ids: string[], updateData: UpdateProductData) {
  try {
    const supabase = createClient()

    // Validate all IDs
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    for (const id of ids) {
      if (!uuidRegex.test(id)) {
        throw new Error(`Invalid product ID format: ${id}`)
      }
    }

    // Validate input data
    const validation = validateProductData(updateData)
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${Object.values(validation.errors).join(", ")}`)
    }

    // Sanitize input
    const sanitizedData = sanitizeProductData(updateData)

    const { data, error } = await supabase
      .from("products")
      .update({
        ...sanitizedData,
        updated_at: new Date().toISOString(),
      })
      .in("id", ids)
      .select()

    if (error) {
      throw new Error(`Failed to bulk update products: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error bulk updating products:", error)
    throw error
  }
}

export async function bulkDeleteProducts(ids: string[]) {
  try {
    const supabase = createClient()

    // Validate all IDs
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    for (const id of ids) {
      if (!uuidRegex.test(id)) {
        throw new Error(`Invalid product ID format: ${id}`)
      }
    }

    // Soft delete by setting is_active to false
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .in("id", ids)
      .select()

    if (error) {
      throw new Error(`Failed to bulk delete products: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error bulk deleting products:", error)
    throw error
  }
}

// Get product categories
export async function getProductCategories() {
  try {
    const supabase = createClient()

    const { data, error } = await supabase.from("product_categories").select("*").eq("is_active", true).order("name")

    if (error) {
      throw new Error(`Failed to fetch product categories: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error fetching product categories:", error)
    throw error
  }
}

// Get locations for inventory setup
export async function getLocations() {
  try {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("locations")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("name")

    if (error) {
      throw new Error(`Failed to fetch locations: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error fetching locations:", error)
    throw error
  }
}

// Get inventory for a specific location
export async function getLocationInventory(locationId: string) {
  try {
    const supabase = createClient()

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(locationId)) {
      throw new Error("Invalid location ID format")
    }

    const { data, error } = await supabase
      .from("product_inventory")
      .select(`
        *,
        products (
          id,
          name,
          sku,
          base_retail_price,
          brand,
          size_volume,
          unit,
          is_active,
          product_categories (
            id,
            name,
            color
          )
        )
      `)
      .eq("location_id", locationId)
      .order("products(name)")

    if (error) {
      throw new Error(`Failed to fetch location inventory: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Error fetching location inventory:", error)
    throw error
  }
}

// Adjust inventory for a product at a location
export async function adjustInventory(
  productId: string,
  locationId: string,
  adjustment: {
    type: "add" | "subtract" | "set"
    quantity: number
    reason?: string
    notes?: string
  },
) {
  try {
    const supabase = createClient()

    // Validate UUID formats
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(productId) || !uuidRegex.test(locationId)) {
      throw new Error("Invalid product or location ID format")
    }

    // Get current inventory
    const { data: currentInventory, error: fetchError } = await supabase
      .from("product_inventory")
      .select("id, current_stock")
      .eq("product_id", productId)
      .eq("location_id", locationId)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        throw new Error("Product inventory not found for this location")
      }
      throw new Error(`Failed to fetch current inventory: ${fetchError.message}`)
    }

    // Calculate new stock level
    let newStock: number
    switch (adjustment.type) {
      case "add":
        newStock = currentInventory.current_stock + adjustment.quantity
        break
      case "subtract":
        newStock = currentInventory.current_stock - adjustment.quantity
        break
      case "set":
        newStock = adjustment.quantity
        break
      default:
        throw new Error("Invalid adjustment type")
    }

    // Ensure stock doesn't go negative
    if (newStock < 0) {
      throw new Error("Adjustment would result in negative stock")
    }

    // Update inventory
    const { data: updatedInventory, error: updateError } = await supabase
      .from("product_inventory")
      .update({
        current_stock: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", currentInventory.id)
      .select()
      .single()

    if (updateError) {
      throw new Error(`Failed to update inventory: ${updateError.message}`)
    }

    // Get current user for transaction log
    const {
      data: { user },
    } = await supabase.auth.getUser()

    // Log the transaction
    const transactionData = {
      product_id: productId,
      location_id: locationId,
      transaction_type: adjustment.type === "add" ? "add" : adjustment.type === "subtract" ? "subtract" : "set",
      quantity_change:
        adjustment.type === "set"
          ? newStock - currentInventory.current_stock
          : adjustment.type === "add"
            ? adjustment.quantity
            : -adjustment.quantity,
      quantity_after: newStock,
      reason: adjustment.reason || null,
      notes: adjustment.notes || null,
      user_id: user?.id || null,
    }

    const { error: transactionError } = await supabase.from("product_transactions").insert(transactionData)

    if (transactionError) {
      console.error("Failed to log transaction:", transactionError)
      // Don't throw here, inventory was updated successfully
    }

    return updatedInventory
  } catch (error) {
    console.error("Error adjusting inventory:", error)
    throw error
  }
}

// Create a new product category
export async function createProductCategory(categoryData: {
  name: string
  description?: string
  color: string
  is_active?: boolean
}) {
  try {
    const supabase = createClient()

    // Validate input
    if (!categoryData.name || categoryData.name.trim().length === 0) {
      throw new Error("Category name is required")
    }

    if (!categoryData.color || categoryData.color.trim().length === 0) {
      throw new Error("Category color is required")
    }

    // Check if category name already exists
    const { data: existingCategory, error: checkError } = await supabase
      .from("product_categories")
      .select("id")
      .eq("name", categoryData.name.trim())
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      throw new Error("Failed to check category uniqueness")
    }

    if (existingCategory) {
      throw new Error("A category with this name already exists")
    }

    // Create the category
    const { data, error } = await supabase
      .from("product_categories")
      .insert({
        name: categoryData.name.trim(),
        description: categoryData.description?.trim() || null,
        color: categoryData.color.trim(),
        is_active: categoryData.is_active ?? true,
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create category: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Error creating product category:", error)
    throw error
  }
}
