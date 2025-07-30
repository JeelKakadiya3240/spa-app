import { createClient } from "@/lib/supabase"

const supabase = createClient()

export type Product = {
  id: string
  name: string
  brand: string | null
  category_id: string | null
  base_retail_price: number
  description: string | null
  sku: string | null
  size_volume: string | null
  unit: string
  is_active: boolean
  created_at: string
  updated_at: string
  location_inventory?: ProductInventory[]
}

export type ProductInventory = {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  location_price: number | null
  created_at: string
  updated_at: string
}

export type ProductCategory = {
  id: string
  name: string
  description: string | null
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export async function getProducts(): Promise<Product[]> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        location_inventory:product_inventory(*)
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching products:", error)
      if (error.message.includes("does not exist") || error.message.includes("relation")) {
        console.log("Products table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(error.message)
    }

    return data || []
  } catch (err) {
    console.error("Error in getProducts:", err)
    return []
  }
}

export async function createProduct(productData: Partial<Product & { location_inventory: any[] }>) {
  try {
    const { location_inventory, ...mainData } = productData

    const cleanData = {
      name: mainData.name?.trim() || "",
      brand: mainData.brand?.trim() || null,
      category_id: mainData.category_id?.trim() || null,
      base_retail_price: mainData.base_retail_price || 0,
      description: mainData.description?.trim() || null,
      sku: mainData.sku?.trim() || null,
      size_volume: mainData.size_volume?.trim() || null,
      unit: mainData.unit || "piece",
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
    }

    const { data: product, error: productError } = await supabase.from("products").insert([cleanData]).select().single()

    if (productError) {
      console.error("Error creating product:", productError)
      throw new Error(productError.message)
    }

    // Create inventory records if provided
    if (location_inventory && location_inventory.length > 0) {
      const inventoryData = location_inventory.map((inv) => ({
        product_id: product.id,
        location_id: inv.location_id,
        current_stock: inv.current_stock || 0,
        reorder_level: inv.reorder_level || 5,
        location_price: inv.location_price || null,
      }))

      const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryData)

      if (inventoryError) {
        console.error("Error creating product inventory:", inventoryError)
        // Don't throw here, product was created successfully
      }
    }

    return product
  } catch (err) {
    console.error("Error in createProduct:", err)
    throw new Error("Failed to create product")
  }
}

export async function updateProduct(id: string, productData: Partial<Product & { location_inventory: any[] }>) {
  try {
    const { location_inventory, ...mainData } = productData

    const cleanData = {
      name: mainData.name?.trim() || "",
      brand: mainData.brand?.trim() || null,
      category_id: mainData.category_id?.trim() || null,
      base_retail_price: mainData.base_retail_price || 0,
      description: mainData.description?.trim() || null,
      sku: mainData.sku?.trim() || null,
      size_volume: mainData.size_volume?.trim() || null,
      unit: mainData.unit || "piece",
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
    }

    const { data: product, error: productError } = await supabase
      .from("products")
      .update(cleanData)
      .eq("id", id)
      .select()
      .single()

    if (productError) {
      console.error("Error updating product:", productError)
      throw new Error(productError.message)
    }

    // Update inventory records if provided
    if (location_inventory && location_inventory.length > 0) {
      // Delete existing inventory
      await supabase.from("product_inventory").delete().eq("product_id", id)

      // Create new inventory records
      const inventoryData = location_inventory.map((inv) => ({
        product_id: id,
        location_id: inv.location_id,
        current_stock: inv.current_stock || 0,
        reorder_level: inv.reorder_level || 5,
        location_price: inv.location_price || null,
      }))

      const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryData)

      if (inventoryError) {
        console.error("Error updating product inventory:", inventoryError)
        // Don't throw here, product was updated successfully
      }
    }

    return product
  } catch (err) {
    console.error("Error in updateProduct:", err)
    throw new Error("Failed to update product")
  }
}

export async function deleteProduct(id: string) {
  try {
    const { error } = await supabase.from("products").update({ is_active: false }).eq("id", id)

    if (error) {
      console.error("Error deleting product:", error)
      throw new Error(error.message)
    }

    return true
  } catch (err) {
    console.error("Error in deleteProduct:", err)
    throw new Error("Failed to delete product")
  }
}

export async function getProductCategories(): Promise<ProductCategory[]> {
  try {
    const { data, error } = await supabase.from("product_categories").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("Error fetching product categories:", error)
      if (error.message.includes("does not exist") || error.message.includes("relation")) {
        console.log("Product categories table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(error.message)
    }

    return data || []
  } catch (err) {
    console.error("Error in getProductCategories:", err)
    return []
  }
}

export async function createProductCategory(categoryData: Partial<ProductCategory>) {
  try {
    const cleanData = {
      name: categoryData.name?.trim() || "",
      description: categoryData.description?.trim() || null,
      color: categoryData.color || "#3b82f6",
      is_active: categoryData.is_active !== undefined ? categoryData.is_active : true,
    }

    const { data, error } = await supabase.from("product_categories").insert([cleanData]).select().single()

    if (error) {
      console.error("Error creating product category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in createProductCategory:", err)
    throw new Error("Failed to create product category")
  }
}

export async function updateProductCategory(id: string, categoryData: Partial<ProductCategory>) {
  try {
    const cleanData = {
      name: categoryData.name?.trim() || "",
      description: categoryData.description?.trim() || null,
      color: categoryData.color || "#3b82f6",
      is_active: categoryData.is_active !== undefined ? categoryData.is_active : true,
    }

    const { data, error } = await supabase.from("product_categories").update(cleanData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating product category:", error)
      throw new Error(error.message)
    }

    return data
  } catch (err) {
    console.error("Error in updateProductCategory:", err)
    throw new Error("Failed to update product category")
  }
}

export async function deleteProductCategory(id: string) {
  try {
    const { error } = await supabase.from("product_categories").update({ is_active: false }).eq("id", id)

    if (error) {
      console.error("Error deleting product category:", error)
      throw new Error(error.message)
    }

    return true
  } catch (err) {
    console.error("Error in deleteProductCategory:", err)
    throw new Error("Failed to delete product category")
  }
}
