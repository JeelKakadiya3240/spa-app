# API Usage Examples

## Treatment Management

### Creating a Treatment with Category
\`\`\`typescript
import { createTreatment } from '@/lib/treatments'

const newTreatment = await createTreatment({
  name: "Deep Cleansing Facial",
  description: "A thorough facial treatment that deep cleans pores and rejuvenates skin",
  duration: 90,
  base_price: 150.00,
  treatment_categories: "facial-category-uuid"
})
\`\`\`

### Getting Treatments with Categories and Add-ons
\`\`\`typescript
import { getTreatments } from '@/lib/treatments'

// Get all active treatments with their categories and associated add-ons
const treatments = await getTreatments({ 
  isActive: true,
  categoryId: "facial-category-uuid" 
})

// Each treatment includes:
// - Basic treatment info
// - category: { id, name, color, icon }
// - addons: TreatmentAddon[]
\`\`\`

### Creating Treatment Add-ons
\`\`\`typescript
import { createTreatmentAddon } from '@/lib/treatments'

// Universal add-on (can be added to any treatment)
const universalAddon = await createTreatmentAddon({
  name: "Aromatherapy Enhancement",
  description: "Essential oil aromatherapy during treatment",
  duration: 0, // No additional time
  base_price: 25.00,
  treatment_id: null // Universal
})

// Treatment-specific add-on
const specificAddon = await createTreatmentAddon({
  name: "LED Light Therapy",
  description: "Red light therapy for anti-aging",
  duration: 15,
  base_price: 40.00,
  treatment_id: "facial-treatment-uuid" // Specific to facial
})
\`\`\`

## Package Management

### Creating a Package with Multiple Treatments
\`\`\`typescript
import { createPackage } from '@/lib/packages'

const newPackage = await createPackage({
  name: "Glow Starter Package",
  description: "Perfect introduction to our facial services",
  total_price: 380.00, // Discounted from individual prices
  expires_months: 6,
  treatments: [
    { treatment_id: "deep-cleansing-facial-uuid", quantity: 2 },
    { treatment_id: "hydrating-facial-uuid", quantity: 1 }
  ],
  location_ids: ["location-1-uuid", "location-2-uuid"]
})
\`\`\`

### Package Purchase and Session Management
\`\`\`typescript
import { purchasePackage, usePackageSession } from '@/lib/packages'

// Client purchases package
const packageSession = await purchasePackage({
  client_id: "client-uuid",
  package_id: "package-uuid",
  location_id: "location-uuid",
  total_paid: 380.00,
  payment_method: "credit_card"
})

// Client uses a session for an appointment
await usePackageSession(
  packageSession.id,
  "treatment-uuid",
  "location-uuid",
  "appointment-uuid", // optional
  "Client used session for deep cleansing facial"
)
\`\`\`

## Product Management

### Creating Products with Categories
\`\`\`typescript
import { createProduct } from '@/lib/products'

const newProduct = await createProduct({
  name: "Vitamin C Serum",
  description: "High-potency vitamin C serum for brightening",
  sku: "VCS-001",
  category_id: "skincare-category-uuid",
  base_retail_price: 85.00,
  brand: "SkinLux",
  size_volume: "30ml",
  unit: "each",
  is_taxable: true,
  requires_prescription: false,
  location_inventory: [
    {
      location_id: "location-1-uuid",
      current_stock: 50,
      reorder_level: 10,
      unit_cost: 42.50,
      location_price: 85.00
    }
  ]
})
\`\`\`

### Inventory Management
\`\`\`typescript
import { adjustInventory, getLowStockProducts } from '@/lib/products'

// Adjust inventory (restock)
await adjustInventory(
  "inventory-record-uuid",
  25, // quantity to add
  "restock",
  "Weekly restock delivery"
)

// Get low stock alerts
const lowStockItems = await getLowStockProducts("location-uuid")
\`\`\`

## Category Management

### Treatment Categories
\`\`\`typescript
import { createCategory, getCategories } from '@/lib/categories'

const newCategory = await createCategory({
  name: "Facial Treatments",
  description: "All facial and skincare treatments",
  color: "#FF6B6B",
  icon: "✨"
})

const categories = await getCategories(true) // include usage stats
\`\`\`

### Product Categories
\`\`\`typescript
import { createProductCategory } from '@/lib/products'

const productCategory = await createProductCategory({
  name: "Skincare",
  description: "Professional skincare products",
  color: "#4ECDC4"
})
\`\`\`

## Location-Specific Operations

### Getting Location-Specific Data
\`\`\`typescript
import { getTreatments } from '@/lib/treatments'
import { getProducts } from '@/lib/products'
import { getPackages } from '@/lib/packages'

// Get treatments available at specific location
const locationTreatments = await getTreatments({ 
  locationId: "location-uuid",
  isActive: true 
})

// Get products with inventory at specific location
const locationProducts = await getProducts({ 
  locationId: "location-uuid" 
})

// Get packages available at specific location
const locationPackages = await getPackages({ 
  locationId: "location-uuid",
  isActive: true 
})
\`\`\`

### Package Location Validation
\`\`\`typescript
import { validatePackageForLocation } from '@/lib/packages'

const validation = await validatePackageForLocation(
  "package-uuid",
  "location-uuid"
)

if (validation.canAssign) {
  // Package can be assigned to location
  console.log("Available treatments:", validation.availableTreatments)
} else {
  // Missing treatments prevent assignment
  console.log("Missing treatments:", validation.missingTreatments)
}
\`\`\`

## Client Booking Flow Example

### Complete Booking with Add-ons
\`\`\`typescript
// 1. Get available treatments for location
const treatments = await getTreatments({ 
  locationId: "location-uuid",
  isActive: true 
})

// 2. Client selects treatment
const selectedTreatment = treatments.find(t => t.id === "selected-treatment-uuid")

// 3. Get available add-ons (universal + treatment-specific)
const availableAddons = await getTreatmentAddons({ 
  treatmentId: selectedTreatment.id,
  isActive: true 
})

// 4. Calculate total price
const treatmentPrice = selectedTreatment.base_price
const addonPrices = selectedAddons.reduce((sum, addon) => sum + addon.base_price, 0)
const totalPrice = treatmentPrice + addonPrices

// 5. Check consent requirements
const consentRequired = selectedTreatment.consent_required || 
  selectedAddons.some(addon => addon.consent_required)

// 6. Create booking (implementation depends on booking system)
if (!consentRequired || clientConsentGiven) {
  // Proceed with booking
}
\`\`\`

This API structure provides comprehensive management of spa services, products, and packages with full location support and flexible pricing models.
