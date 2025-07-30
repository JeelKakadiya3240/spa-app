# Spa Management System Architecture

## Core Components Overview

### 1. Treatments (Core Services)
Treatments are the foundation services offered by the spa.

**Key Properties:**
- `name`: Service name (e.g., "Deep Cleansing Facial")
- `description`: Detailed service description
- `duration`: Service duration in minutes
- `base_price`: Base pricing for the service
- `treatment_categories`: Links to treatment category for organization
- `consent_required`: Boolean flag for services requiring consent
- `consent_text`: Custom consent text if required
- `is_active`: Active/inactive status

**Database Structure:**
\`\`\`sql
CREATE TABLE treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  duration INTEGER NOT NULL,
  base_price DECIMAL(10,2) NOT NULL,
  treatment_categories UUID REFERENCES treatment_categories(id),
  consent_required BOOLEAN DEFAULT false,
  consent_text TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

### 2. Treatment Categories
Organize treatments into logical groups with visual styling.

**Key Properties:**
- `name`: Category name (e.g., "Facial Treatments", "Body Treatments")
- `description`: Category description
- `color`: Hex color code for UI display
- `display_order`: Sort order for display
- `is_active`: Active/inactive status

### 3. Treatment Add-ons
Additional services that enhance or complement treatments.

**Key Properties:**
- `name`: Add-on name (e.g., "LED Light Therapy", "Aromatherapy")
- `description`: Add-on description
- `duration`: Additional time required
- `base_price`: Additional cost
- `treatment_id`: Optional - links to specific treatment, NULL for universal add-ons
- `consent_required`: Boolean flag for add-ons requiring consent
- `is_active`: Active/inactive status

**Relationship Types:**
- **Universal Add-ons**: `treatment_id = NULL` - can be added to any treatment
- **Treatment-Specific**: `treatment_id = UUID` - only available for specific treatment

### 4. Products (Physical Items)
Physical products sold by the spa.

**Key Properties:**
- `name`: Product name
- `description`: Product description
- `sku`: Stock Keeping Unit identifier
- `category_id`: Links to product category
- `base_retail_price`: Retail price
- `brand`: Product brand
- `size_volume`: Size/volume information
- `unit`: Unit of measurement (each, ml, g, etc.)
- `is_taxable`: Tax applicability
- `requires_prescription`: Prescription requirement flag
- `is_active`: Active/inactive status

**Inventory Management:**
\`\`\`sql
CREATE TABLE product_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  location_id UUID REFERENCES locations(id),
  current_stock INTEGER DEFAULT 0,
  reorder_level INTEGER DEFAULT 0,
  unit_cost DECIMAL(10,2),
  location_price DECIMAL(10,2),
  last_restocked TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

### 5. Product Categories
Organize products into logical groups.

**Key Properties:**
- `name`: Category name (e.g., "Skincare", "Supplements")
- `description`: Category description
- `color`: Hex color code for UI display
- `is_active`: Active/inactive status

### 6. Packages (Service Bundles)
Packages bundle multiple treatments and/or products at discounted rates.

**Key Properties:**
- `name`: Package name (e.g., "Glow Starter Package")
- `description`: Package description
- `total_price`: Total package price (usually discounted)
- `expires_months`: Package validity period
- `is_active`: Active/inactive status

**Package Treatments Relationship:**
\`\`\`sql
CREATE TABLE package_treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID REFERENCES packages(id),
  treatment_id UUID REFERENCES treatments(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

**Package Location Assignment:**
\`\`\`sql
CREATE TABLE package_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID REFERENCES packages(id),
  location_id UUID REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  assigned_by UUID
);
\`\`\`

## System Workflows

### Treatment Booking Flow
1. Client selects a treatment from available treatments at their location
2. System shows compatible add-ons (universal + treatment-specific)
3. Client selects desired add-ons
4. System calculates total price (treatment + add-ons)
5. If consent required, client must agree to consent terms
6. Booking is confirmed

### Package Purchase Flow
1. Client views available packages at their location
2. System validates all package treatments are available at location
3. Client purchases package, creating a package session
4. Package session tracks:
   - Total sessions available (sum of treatment quantities)
   - Sessions remaining
   - Expiration date
   - Usage history

### Package Usage Flow
1. Client books appointment using package session
2. System decrements sessions remaining
3. Usage is logged with treatment details
4. When sessions reach 0, package status changes to "completed"
5. If expiration date passes, package status changes to "expired"

## Location-Based Availability

### Treatment Availability
\`\`\`sql
CREATE TABLE location_treatments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id),
  treatment_id UUID REFERENCES treatments(id),
  location_price DECIMAL(10,2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

### Product Inventory per Location
Each location maintains separate inventory for products with location-specific pricing.

### Package Location Validation
Before assigning a package to a location, the system validates that all treatments in the package are available at that location.

## Pricing Strategy

### Individual Service Pricing
- Base treatment price + selected add-on prices
- Location-specific pricing overrides available

### Package Pricing
- Fixed total price regardless of individual treatment prices
- Typically offers discount compared to individual service pricing
- Example: 3 facials individually = $450, Package price = $380

### Product Pricing
- Base retail price with location-specific overrides
- Inventory tracking affects availability
- Tax calculations based on `is_taxable` flag

## Data Relationships Summary

\`\`\`
Locations
├── Location Treatments (many-to-many with Treatments)
├── Product Inventory (one-to-many with Products)
├── Package Locations (many-to-many with Packages)
└── Package Sessions (client purchases)

Treatments
├── Treatment Categories (many-to-one)
├── Treatment Add-ons (one-to-many, optional)
├── Package Treatments (many-to-many with Packages)
└── Location Treatments (many-to-many with Locations)

Products
├── Product Categories (many-to-one)
├── Product Inventory (one-to-many with Locations)
└── Package Products (future: many-to-many with Packages)

Packages
├── Package Treatments (many-to-many with Treatments)
├── Package Locations (many-to-many with Locations)
└── Package Sessions (one-to-many, client purchases)
\`\`\`

This architecture provides a flexible, scalable system for managing spa services, products, and packages across multiple locations with comprehensive pricing and inventory management.
