# Package System Examples

## Complete Package Validation System

The package system includes comprehensive validation to ensure all treatments and products are available at assigned locations.

### Example 1: Creating a Validated Package

\`\`\`typescript
import { 
  createPackage, 
  validatePackageAtLocations, 
  getLocationAvailability 
} from '@/lib/comprehensive-packages'

// Example package data
const packageData = {
  name: "Ultimate Glow Package",
  description: "Complete skincare treatment with take-home products",
  total_price: 450,
  expires_months: 6,
  treatments: [
    { treatment_id: "facial-deep-cleanse", quantity: 2 },
    { treatment_id: "hydrating-treatment", quantity: 1 }
  ],
  products: [
    { product_id: "vitamin-c-serum", quantity: 1 },
    { product_id: "daily-moisturizer", quantity: 1 },
    { product_id: "gentle-cleanser", quantity: 1 }
  ],
  location_ids: ["location-downtown", "location-uptown"]
}

// Validate before creating
const validation = await validatePackageAtLocations(
  packageData, 
  packageData.location_ids
)

if (!validation.isValid) {
  console.error("Package validation failed:")
  validation.errors.forEach(error => console.error(`- ${error}`))
  return
}

if (validation.warnings.length > 0) {
  console.warn("Package validation warnings:")
  validation.warnings.forEach(warning => console.warn(`- ${warning}`))
}

// Create the package
try {
  const newPackage = await createPackage(packageData)
  console.log("Package created successfully:", newPackage.name)
} catch (error) {
  console.error("Failed to create package:", error.message)
}
\`\`\`

### Example 2: Location Availability Check

\`\`\`typescript
// Get detailed availability information
const availability = await getLocationAvailability(packageData, [
  "location-downtown", 
  "location-uptown"
])

availability.forEach(location => {
  console.log(`\n${location.location_name}:`)
  
  // Treatment availability
  if (location.missing_treatments.length > 0) {
    console.log(`❌ Missing treatments: ${location.missing_treatments.length}`)
  } else {
    console.log(`✅ All treatments available`)
  }
  
  // Product availability
  if (location.missing_products.length > 0) {
    console.log(`❌ Missing products: ${location.missing_products.length}`)
  } else {
    console.log(`✅ All products in inventory`)
  }
  
  // Low stock warnings
  if (location.low_stock_products.length > 0) {
    console.log(`⚠️ Low stock products:`)
    location.low_stock_products.forEach(product => {
      console.log(`  - ${product.product_name}: ${product.current_stock} available, ${product.required_quantity} needed`)
    })
  }
})
\`\`\`

### Example 3: Package Value Calculation

\`\`\`typescript
// Calculate package value and savings
const individualValue = calculatePackageValue(newPackage)
const savings = calculatePackageSavings(newPackage)
const savingsPercentage = calculateSavingsPercentage(newPackage)

console.log(`Package: ${newPackage.name}`)
console.log(`Individual Value: $${individualValue.toFixed(2)}`)
console.log(`Package Price: $${newPackage.total_price.toFixed(2)}`)
console.log(`Client Saves: $${savings.toFixed(2)} (${savingsPercentage}%)`)

// Example output:
// Package: Ultimate Glow Package
// Individual Value: $580.00
// Package Price: $450.00
// Client Saves: $130.00 (22%)
\`\`\`

### Example 4: Package Purchase with Validation

\`\`\`typescript
// Purchase package for a client
const sessionData = {
  client_id: "client-jane-doe",
  package_id: newPackage.id,
  location_id: "location-downtown",
  total_paid: 450,
  payment_method: "card",
  payment_reference: "ch_1234567890",
  notes: "Client excited about the vitamin C serum!"
}

try {
  const session = await purchasePackage(sessionData)
  console.log(`Package purchased successfully!`)
  console.log(`Sessions available: ${session.sessions_remaining}`)
  console.log(`Expires: ${new Date(session.expires_at).toLocaleDateString()}`)
} catch (error) {
  console.error("Purchase failed:", error.message)
  // Might fail if package not available at location
}
\`\`\`

### Example 5: Validation Error Scenarios

\`\`\`typescript
// Scenario 1: Treatment not available at location
const invalidPackage = {
  name: "Spa Day Package",
  total_price: 300,
  expires_months: 6,
  treatments: [
    { treatment_id: "massage-deep-tissue", quantity: 1 }, // Not available at location
    { treatment_id: "facial-basic", quantity: 1 }
  ],
  products: [],
  location_ids: ["location-downtown"]
}

const validation1 = await validatePackageAtLocations(invalidPackage, invalidPackage.location_ids)
// Result: { isValid: false, errors: ['Location "Downtown Spa" does not offer these treatments: Deep Tissue Massage'] }

// Scenario 2: Product out of stock
const lowStockPackage = {
  name: "Product Bundle",
  total_price: 200,
  expires_months: 12,
  treatments: [],
  products: [
    { product_id: "premium-serum", quantity: 5 } // Only 2 in stock
  ],
  location_ids: ["location-uptown"]
}

const validation2 = await validatePackageAtLocations(lowStockPackage, lowStockPackage.location_ids)
// Result: { 
//   isValid: true, 
//   warnings: ['Location "Uptown Spa" has insufficient stock for Premium Serum: 2 available, 5 required'] 
// }
\`\`\`

### Example 6: Dynamic Package Assignment

\`\`\`typescript
// Assign existing package to new location with validation
try {
  await assignPackageToLocation(
    "existing-package-id", 
    "new-location-id", 
    "admin-user-id"
  )
  console.log("Package successfully assigned to new location")
} catch (error) {
  console.error("Assignment failed:", error.message)
  // Will fail if treatments/products not available at new location
}
\`\`\`

## Package Types Examples

### Spa Treatment Package
\`\`\`typescript
const spaPackage = {
  name: "Relaxation Retreat",
  description: "Complete spa experience with luxury products",
  total_price: 380,
  expires_months: 4,
  treatments: [
    { treatment_id: "swedish-massage", quantity: 1 },
    { treatment_id: "aromatherapy-facial", quantity: 1 },
    { treatment_id: "body-wrap", quantity: 1 }
  ],
  products: [
    { product_id: "essential-oil-blend", quantity: 1 },
    { product_id: "luxury-body-lotion", quantity: 1 }
  ]
}
// Individual value: $450, Package price: $380, Savings: $70 (16%)
\`\`\`

### Skincare Intensive Package
\`\`\`typescript
const skincarePackage = {
  name: "Acne Treatment Program",
  description: "6-month acne treatment with professional products",
  total_price: 650,
  expires_months: 8,
  treatments: [
    { treatment_id: "acne-facial", quantity: 4 },
    { treatment_id: "chemical-peel", quantity: 2 }
  ],
  products: [
    { product_id: "salicylic-cleanser", quantity: 2 },
    { product_id: "benzoyl-peroxide-gel", quantity: 2 },
    { product_id: "oil-free-moisturizer", quantity: 2 },
    { product_id: "sunscreen-spf50", quantity: 1 }
  ]
}
// Individual value: $820, Package price: $650, Savings: $170 (21%)
\`\`\`

### Maintenance Package
\`\`\`typescript
const maintenancePackage = {
  name: "Monthly Glow Membership",
  description: "Regular maintenance treatments with product refills",
  total_price: 180,
  expires_months: 3,
  treatments: [
    { treatment_id: "express-facial", quantity: 2 },
    { treatment_id: "brow-shaping", quantity: 2 }
  ],
  products: [
    { product_id: "daily-cleanser", quantity: 1 },
    { product_id: "toner", quantity: 1 }
  ]
}
// Individual value: $220, Package price: $180, Savings: $40 (18%)
\`\`\`

This validation system ensures that clients can only purchase packages that are fully deliverable at their chosen location, preventing booking conflicts and inventory issues.
