# Data Relationships and Business Rules

## Core Relationships

### Treatment → Add-on Associations
\`\`\`typescript
// Add-ons can be:
// 1. Universal (treatment_id = null) - available for any treatment
// 2. Treatment-specific (treatment_id = specific_id) - only for that treatment

interface TreatmentAddon {
  treatment_id: string | null  // null = universal, specific = treatment-only
  // Universal example: "Hot Towel Service" (any treatment)
  // Specific example: "Eyebrow Tinting" (only for facial treatments)
}
\`\`\`

### Package → Content Relationships
\`\`\`typescript
// Packages contain both treatments and products
interface Package {
  treatments: PackageTreatment[]  // Service sessions included
  products: PackageProduct[]      // Physical items included
  locations: PackageLocation[]    // Where package is available
}

// Example: "Glow Package"
// - 3x Facial Treatments
// - 1x Vitamin C Serum (product)
// - Available at Downtown and Mall locations
\`\`\`

### Location → Service Availability
\`\`\`typescript
// Services must be explicitly assigned to locations
interface LocationServices {
  location_treatments: LocationTreatment[]  // Available treatments
  package_locations: PackageLocation[]     // Available packages
  product_inventory: ProductInventory[]    // Stocked products
}
\`\`\`

## Business Rules

### Package Session Logic
\`\`\`typescript
// When client purchases package:
// 1. Calculate total sessions from all treatments
const totalSessions = package.treatments.reduce((sum, pt) => sum + pt.quantity, 0)

// 2. Set expiration based on package terms
const expiresAt = new Date()
expiresAt.setMonth(expiresAt.getMonth() + package.expires_months)

// 3. Track usage
interface PackageSession {
  sessions_remaining: number    // Decrements on use
  total_sessions: number       // Original count
  expires_at: string          // Calculated expiration
  status: 'active' | 'expired' | 'completed'
}
\`\`\`

### Pricing Calculations
\`\`\`typescript
// Individual service pricing
const treatmentTotal = treatment.base_price + addons.reduce((sum, addon) => sum + addon.base_price, 0)

// Package savings calculation
const individualValue = package.treatments.reduce((sum, pt) => 
  sum + (pt.treatment.price * pt.quantity), 0
) + package.products.reduce((sum, pp) => 
  sum + (pp.product.price * pp.quantity), 0
)

const savings = individualValue - package.total_price
const savingsPercentage = (savings / individualValue) * 100
\`\`\`

### Consent Management
\`\`\`typescript
// Consent required if any service requires it
const consentRequired = [
  ...selectedTreatments.filter(t => t.consent_required),
  ...selectedAddons.filter(a => a.consent_required)
].length > 0

// Collect all consent texts
const consentTexts = [
  ...selectedTreatments.filter(t => t.consent_required).map(t => t.consent_text),
  ...selectedAddons.filter(a => a.consent_required).map(a => a.consent_text)
]
\`\`\`

## Data Flow Examples

### New Client First Visit
1. **Service Selection**: Client browses treatments by category
2. **Add-on Selection**: System shows relevant add-ons for chosen treatment
3. **Package Option**: System suggests packages containing selected services
4. **Consent Collection**: Required consent forms presented
5. **Booking Confirmation**: Services scheduled with total pricing

### Package Purchase & Usage
1. **Package Selection**: Client views available packages at their location
2. **Purchase**: Package session created with calculated expiration
3. **Session Usage**: Client books appointment using package session
4. **Session Deduction**: System decrements remaining sessions
5. **Expiration Tracking**: Alerts sent as expiration approaches

### Inventory Management
1. **Product Addition**: New product added with base pricing
2. **Location Stocking**: Inventory levels set per location
3. **Sales Integration**: Product sales automatically deduct inventory
4. **Reorder Alerts**: Low stock notifications generated
5. **Transaction History**: All inventory changes logged
