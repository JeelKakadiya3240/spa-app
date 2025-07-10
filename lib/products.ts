import { createClient } from "@/lib/supabase"

export interface ProductCategory {
  id: string
  name: string
  description?: string
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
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
  unit?: string
  is_taxable: boolean
  requires_prescription: boolean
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
  unit?: string
  is_taxable?: boolean
  requires_prescription?: boolean
  location_inventory?: {
    location_id: string
    current_stock: number
    reorder_level: number
    unit_cost?: number
    location_price?: number
  }[]
}

export interface InventoryAdjustment {
  product_id: string
  location_id: string
  adjustment_type: "add" | "subtract" | "set"
  quantity: number
  reason?: string
  notes?: string
}

// Product Categories
export async function getProductCategories(): Promise<ProductCategory[]> {
  const supabase = createClient()

  const { data, error } = await supabase.from("product_categories").select("*").eq("is_active", true).order("name")

  if (error) {
    console.error("Error fetching product categories:", error)
    throw new Error("Failed to fetch product categories")
  }

  return data || []
}

export async function createProductCategory(
  category: Omit<ProductCategory, "id" | "created_at" | "updated_at" | "is_active">,
): Promise<ProductCategory> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("product_categories")
    .insert({
      ...category,
      is_active: true,
    })
    .select()
    .single()

  if (error) {
    console.error("Error creating product category:", error)
    throw new Error("Failed to create product category")
  }

  return data
}

export async function updateProductCategory(
  id: string,
  updates: Partial<Omit<ProductCategory, "id" | "created_at" | "updated_at">>,
): Promise<ProductCategory> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("product_categories")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    console.error("Error updating product category:", error)
    throw new Error("Failed to update product category")
  }

  return data
}

export async function deleteProductCategory(id: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("product_categories")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    console.error("Error deleting product category:", error)
    throw new Error("Failed to delete product category")
  }
}

// Products
export async function getProducts(filters?: {
  locationId?: string
  categoryId?: string
  search?: string
}): Promise<Product[]> {
  const supabase = createClient()

  let query = supabase.from("products").select("*").eq("is_active", true)

  if (filters?.categoryId) {
    query = query.eq("category_id", filters.categoryId)
  }

  if (filters?.search) {
    query = query.or(
      `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`,
    )
  }

  const { data: products, error } = await query.order("name")

  if (error) {
    console.error("Error fetching products:", error)
    throw new Error("Failed to fetch products")
  }

  if (!products) return []

  // Get categories separately
  const { data: categories } = await supabase.from("product_categories").select("*").eq("is_active", true)

  // Get inventory separately if location filter is specified
  let inventoryData: ProductInventory[] = []
  if (filters?.locationId) {
    const { data: inventory } = await supabase
      .from("product_inventory")
      .select("*")
      .eq("location_id", filters.locationId)

    inventoryData = inventory || []
  } else {
    const { data: inventory } = await supabase.from("product_inventory").select("*")

    inventoryData = inventory || []
  }

  // Combine the data
  const enrichedProducts = products.map((product) => ({
    ...product,
    product_categories: categories?.find((cat) => cat.id === product.category_id),
    product_inventory: inventoryData.filter((inv) => inv.product_id === product.id),
  }))

  // Filter by location if specified
  if (filters?.locationId) {
    return enrichedProducts.filter((product) => product.product_inventory && product.product_inventory.length > 0)
  }

  return enrichedProducts
}

export async function getProduct(id: string): Promise<Product | null> {
  const supabase = createClient()

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .single()

  if (error) {
    console.error("Error fetching product:", error)
    return null
  }

  // Get category
  if (product.category_id) {
    const { data: category } = await supabase
      .from("product_categories")
      .select("*")
      .eq("id", product.category_id)
      .single()

    if (category) {
      product.product_categories = category
    }
  }

  // Get inventory
  const { data: inventory } = await supabase.from("product_inventory").select("*").eq("product_id", product.id)

  if (inventory) {
    product.product_inventory = inventory
  }

  return product
}

export async function createProduct(productData: CreateProductData): Promise<Product> {
  const supabase = createClient()

  // Create the product
  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name: productData.name,
      description: productData.description,
      sku: productData.sku,
      category_id: productData.category_id,
      base_retail_price: productData.base_retail_price,
      brand: productData.brand,
      size_volume: productData.size_volume,
      unit: productData.unit || "each",
      is_taxable: productData.is_taxable ?? true,
      requires_prescription: productData.requires_prescription ?? false,
      is_active: true,
    })
    .select()
    .single()

  if (productError) {
    console.error("Error creating product:", productError)
    throw new Error("Failed to create product")
  }

  // Create inventory records
  if (productData.location_inventory && productData.location_inventory.length > 0) {
    const inventoryRecords = productData.location_inventory.map((inv) => ({
      product_id: product.id,
      location_id: inv.location_id,
      current_stock: inv.current_stock,
      reorder_level: inv.reorder_level,
      unit_cost: inv.unit_cost || 0,
      location_price: inv.location_price || product.base_retail_price,
    }))

    const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryRecords)

    if (inventoryError) {
      console.error("Error creating inventory records:", inventoryError)
      // Don't throw here, product was created successfully
    }
  }

  return product
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, "id" | "created_at" | "updated_at">>,
): Promise<Product> {
  const supabase = createClient()

  const { data, error } = await supabase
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
    throw new Error("Failed to update product")
  }

  return data
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("products")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    console.error("Error deleting product:", error)
    throw new Error("Failed to delete product")
  }
}

// Inventory Management - This is the missing function
export async function getLocationInventory(locationId: string): Promise<ProductInventory[]> {
  const supabase = createClient()

  const { data: inventory, error } = await supabase
    .from("product_inventory")
    .select("*")
    .eq("location_id", locationId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching location inventory:", error)
    throw new Error("Failed to fetch location inventory")
  }

  if (!inventory) return []

  // Get products separately
  const productIds = inventory.map((inv) => inv.product_id)
  const { data: products } = await supabase.from("products").select("*").in("id", productIds).eq("is_active", true)

  // Get categories separately
  const categoryIds = products?.map((p) => p.category_id).filter(Boolean) || []
  const { data: categories } = await supabase.from("product_categories").select("*").in("id", categoryIds)

  // Get location info
  const { data: location } = await supabase.from("locations").select("id, name, slug").eq("id", locationId).single()

  // Combine the data
  return inventory.map((inv) => {
    const product = products?.find((p) => p.id === inv.product_id)
    const category = categories?.find((c) => c.id === product?.category_id)

    return {
      ...inv,
      products: product
        ? {
            ...product,
            product_categories: category,
          }
        : undefined,
      locations: location,
    }
  })
}

export async function adjustInventory(
  inventoryId: string,
  adjustment: number,
  type: string,
  notes?: string,
): Promise<void> {
  const supabase = createClient()

  // Get current inventory record
  const { data: currentInventory, error: fetchError } = await supabase
    .from("product_inventory")
    .select("current_stock, product_id, location_id")
    .eq("id", inventoryId)
    .single()

  if (fetchError) {
    console.error("Error fetching current inventory:", fetchError)
    throw new Error("Failed to fetch current inventory")
  }

  // Calculate new quantity
  const newQuantity = Math.max(0, currentInventory.current_stock + adjustment)

  // Update inventory
  const { error: updateError } = await supabase
    .from("product_inventory")
    .update({
      current_stock: newQuantity,
      last_restocked: adjustment > 0 ? new Date().toISOString() : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq("id", inventoryId)

  if (updateError) {
    console.error("Error updating inventory:", updateError)
    throw new Error("Failed to update inventory")
  }

  // Log the transaction
  const { error: logError } = await supabase.from("product_transactions").insert({
    product_id: currentInventory.product_id,
    location_id: currentInventory.location_id,
    transaction_type: type,
    quantity_change: adjustment,
    quantity_after: newQuantity,
    reason: type,
    notes: notes,
  })

  if (logError) {
    console.error("Error logging transaction:", logError)
    // Don't throw here, the inventory update was successful
  }
}

export async function getProductInventory(filters?: {
  locationId?: string
  lowStock?: boolean
}): Promise<ProductInventory[]> {
  const supabase = createClient()

  let query = supabase.from("product_inventory").select("*")

  if (filters?.locationId) {
    query = query.eq("location_id", filters.locationId)
  }

  if (filters?.lowStock) {
    query = query.filter("current_stock", "lte", "reorder_level")
  }

  const { data: inventory, error } = await query.order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching inventory:", error)
    throw new Error("Failed to fetch inventory")
  }

  if (!inventory || inventory.length === 0) return []

  // Get products and locations separately
  const productIds = inventory.map((inv) => inv.product_id)
  const locationIds = [...new Set(inventory.map((inv) => inv.location_id))]

  const { data: products } = await supabase.from("products").select("*").in("id", productIds).eq("is_active", true)

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, slug")
    .in("id", locationIds)
    .eq("is_active", true)

  // Combine the data
  return inventory
    .map((inv) => ({
      ...inv,
      products: products?.find((p) => p.id === inv.product_id),
      locations: locations?.find((l) => l.id === inv.location_id),
    }))
    .filter((item) => item.products && item.locations)
}

// Low Stock Alerts
export async function getLowStockProducts(locationId?: string): Promise<any[]> {
  const supabase = createClient()

  let query = supabase.from("product_inventory").select("*").filter("current_stock", "lte", "reorder_level")

  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  const { data: inventory, error } = await query.order("current_stock", { ascending: true })

  if (error) {
    console.error("Error fetching low stock products:", error)
    throw new Error("Failed to fetch low stock products")
  }

  if (!inventory || inventory.length === 0) return []

  // Get products and locations separately
  const productIds = inventory.map((inv) => inv.product_id)
  const locationIds = [...new Set(inventory.map((inv) => inv.location_id))]

  const { data: products } = await supabase.from("products").select("*").in("id", productIds).eq("is_active", true)

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, slug")
    .in("id", locationIds)
    .eq("is_active", true)

  // Combine the data
  return inventory
    .map((inv) => ({
      ...inv,
      products: products?.find((p) => p.id === inv.product_id),
      locations: locations?.find((l) => l.id === inv.location_id),
    }))
    .filter((item) => item.products && item.locations)
}

// Product Transactions
export async function getProductTransactions(filters?: {
  productId?: string
  locationId?: string
  limit?: number
}): Promise<any[]> {
  const supabase = createClient()

  let query = supabase.from("product_transactions").select("*").order("created_at", { ascending: false })

  if (filters?.productId) {
    query = query.eq("product_id", filters.productId)
  }

  if (filters?.locationId) {
    query = query.eq("location_id", filters.locationId)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data: transactions, error } = await query

  if (error) {
    console.error("Error fetching product transactions:", error)
    throw new Error("Failed to fetch product transactions")
  }

  if (!transactions || transactions.length === 0) return []

  // Get products and locations separately
  const productIds = [...new Set(transactions.map((t) => t.product_id))]
  const locationIds = [...new Set(transactions.map((t) => t.location_id))]

  const { data: products } = await supabase.from("products").select("id, name, sku").in("id", productIds)

  const { data: locations } = await supabase.from("locations").select("id, name, slug").in("id", locationIds)

  // Combine the data
  return transactions.map((transaction) => ({
    ...transaction,
    products: products?.find((p) => p.id === transaction.product_id),
    locations: locations?.find((l) => l.id === transaction.location_id),
  }))
}
