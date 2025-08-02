# Complete Supabase Database Schema Documentation

This document contains the complete schema documentation for the JSO SPA booking system database.

## Database Overview

The database consists of multiple schemas:
- **auth**: Supabase authentication system
- **public**: Main application tables
- **realtime**: Real-time messaging system
- **storage**: File storage system
- **vault**: Secrets management

## Schema Summary

### Auth Schema (Supabase Authentication)
- `audit_log_entries` - Authentication audit logs
- `flow_state` - OAuth flow state management
- `identities` - User identity providers
- `instances` - Auth instances
- `mfa_amr_claims` - Multi-factor authentication claims
- `mfa_challenges` - MFA challenges
- `mfa_factors` - MFA factors/methods
- `one_time_tokens` - One-time authentication tokens
- `refresh_tokens` - JWT refresh tokens
- `saml_providers` - SAML identity providers
- `saml_relay_states` - SAML relay states
- `schema_migrations` - Auth schema migrations
- `sessions` - User sessions
- `sso_domains` - SSO domain configurations
- `sso_providers` - SSO providers
- `users` - User accounts

### Public Schema (Application Data)

#### Core Business Tables
- `locations` - Spa/clinic locations
- `treatments` - Available treatments/services
- `treatment_categories` - Treatment categorization
- `appointments` - Appointment bookings
- `client_profiles` - Client information
- `user_profiles` - Staff/admin user profiles

#### Room & Equipment Management
- `rooms` - Physical rooms at locations
- `room_types` - Types of rooms (massage, facial, etc.)
- `room_bookings` - Room reservation system
- `equipment` - Equipment inventory
- `equipment_bookings` - Equipment reservations
- `room_equipment` - Equipment assigned to rooms

#### Treatment Configuration
- `location_treatments` - Treatments available at each location
- `treatment_room_requirements` - Room requirements for treatments
- `treatment_equipment_requirements` - Equipment requirements for treatments
- `treatment_location_settings` - Location-specific treatment settings
- `treatment_addons` - Add-on services
- `treatment_addon_associations` - Treatment-addon relationships

#### Appointment System
- `client_appointments` - Client appointment history
- `appointment_treatments` - Treatments in appointments
- `appointment_addons` - Add-ons in appointments
- `appointment_packages` - Package sessions used in appointments

#### Package System
- `packages` - Service packages
- `package_sessions` - Individual sessions within packages
- `client_packages` - Packages purchased by clients
- `package_treatments` - Treatments included in packages
- `package_locations` - Package availability by location
- `package_products` - Products included in packages
- `package_analytics` - Package performance metrics
- `package_renewals` - Package renewal tracking
- `package_revenue_tracking` - Revenue from packages
- `package_session_usage` - Usage tracking for package sessions
- `package_expiration_alerts` - Expiration notifications

#### Product & Inventory Management
- `products` - Retail products
- `product_categories` - Product categorization
- `product_inventory` - Inventory levels by location
- `product_transactions` - Product sales/adjustments
- `stock_adjustments` - Inventory adjustments
- `location_product_inventory` - Location-specific inventory

#### Forms & Analytics
- `first_visit_forms` - New client intake forms
- `form_analytics` - Form completion analytics
- `user_activity` - User activity tracking

#### Promotions & Pricing
- `promotions` - Promotional campaigns
- `promotion_usage` - Promotion usage tracking
- `promotion_location_pricing` - Location-specific promotion pricing
- `location_treatment_price_history` - Treatment price change history

#### User Management
- `user_location_assignments` - Staff location assignments
- `client_sessions` - Client session tracking
- `client_contracts` - Client contracts/agreements

#### System Tables
- `booking_conflicts` - Booking conflict resolution

### Realtime Schema
- `messages` - Real-time messages
- `messages_YYYY_MM_DD` - Daily message partitions
- `schema_migrations` - Realtime schema migrations
- `subscription` - Real-time subscriptions

### Storage Schema
- `buckets` - Storage buckets
- `migrations` - Storage migrations
- `objects` - Stored files/objects
- `s3_multipart_uploads` - Multipart upload tracking
- `s3_multipart_uploads_parts` - Multipart upload parts

### Vault Schema
- `secrets` - Encrypted secrets storage

## Key Relationships

### Core Entity Relationships
\`\`\`
locations (1) -> (many) rooms
locations (1) -> (many) user_profiles (staff)
locations (1) -> (many) appointments
locations (1) -> (many) location_treatments

treatments (1) -> (many) location_treatments
treatments (1) -> (many) appointment_treatments
treatments (1) -> (many) treatment_room_requirements
treatments (1) -> (many) treatment_equipment_requirements

client_profiles (1) -> (many) appointments
client_profiles (1) -> (many) client_packages

rooms (1) -> (many) room_bookings
room_types (1) -> (many) rooms
room_types (1) -> (many) treatment_room_requirements

equipment (1) -> (many) equipment_bookings
equipment (1) -> (many) treatment_equipment_requirements
equipment (1) -> (many) room_equipment
\`\`\`

### Package System Relationships
\`\`\`
packages (1) -> (many) package_sessions
packages (1) -> (many) client_packages
packages (1) -> (many) package_treatments
packages (1) -> (many) package_locations

client_packages (1) -> (many) package_sessions
package_sessions (1) -> (many) appointment_packages
\`\`\`

### Appointment System Relationships
\`\`\`
appointments (1) -> (many) appointment_treatments
appointments (1) -> (many) appointment_addons
appointments (1) -> (many) appointment_packages
appointments -> client_profiles (many to 1)
appointments -> locations (many to 1)
\`\`\`

## Row Level Security (RLS) Status

### Tables with RLS Enabled
Most application tables have RLS enabled with varying numbers of policies:

**High Security (10+ policies):**
- `location_treatments` (15 policies)
- `treatment_addons` (10 policies)
- `user_location_assignments` (10 policies)

**Medium Security (5-9 policies):**
- `locations` (9 policies)
- `treatments` (7 policies)
- `treatment_addon_associations` (6 policies)
- `user_profiles` (5 policies)

**Basic Security (1-4 policies):**
- Most other application tables have 1-4 policies

### Tables without RLS
System and infrastructure tables typically don't have RLS:
- `equipment`, `equipment_bookings`
- `room_bookings`, `room_equipment`, `room_types`, `rooms`
- `booking_conflicts`
- `promotion_*` tables
- `stock_adjustments`
- Various system tables

## Extensions Installed

- `plpgsql` (1.0) - PostgreSQL procedural language
- `pg_stat_statements` (1.11) - Query statistics
- `pgcrypto` (1.3) - Cryptographic functions
- `uuid-ossp` (1.1) - UUID generation
- `pg_graphql` (1.5.11) - GraphQL support
- `supabase_vault` (0.3.1) - Secrets management

## Data Types Used

### Common Data Types
- `uuid` - Primary keys and foreign keys
- `text` - Variable length text
- `character varying(n)` - Limited length text
- `boolean` - True/false values
- `timestamp with time zone` - Timestamps with timezone
- `timestamp without time zone` - Local timestamps
- `numeric` - Decimal numbers for prices
- `integer` - Whole numbers
- `bigint` - Large integers
- `jsonb` - JSON binary data
- `inet` - IP addresses

### Custom Types (USER-DEFINED)
The system uses several custom enumeration types for:
- Authentication factors
- Authentication levels
- Token types
- Other domain-specific enumerations

## Key Indexes and Constraints

### Primary Keys
All tables use UUID primary keys for better distribution and security.

### Foreign Key Relationships
The system maintains referential integrity through extensive foreign key constraints connecting:
- Locations to their resources (rooms, equipment, staff)
- Treatments to their requirements and availability
- Appointments to clients, locations, and services
- Packages to their components and usage
- Users to their locations and activities

### Unique Constraints
- Email uniqueness in user systems
- Slug uniqueness for locations
- Various business rule constraints

## Performance Considerations

### Partitioning
- Realtime messages are partitioned by date (`messages_YYYY_MM_DD`)

### Indexing Strategy
- Primary keys are automatically indexed
- Foreign keys should have indexes for join performance
- Frequently queried columns (dates, status fields) likely have indexes

## Security Model

### Authentication
- Supabase handles authentication through the `auth` schema
- Users are stored in `auth.users`
- Application profiles in `public.user_profiles` and `public.client_profiles`

### Authorization
- Row Level Security policies control data access
- Policies vary by table based on business requirements
- Most sensitive data (user profiles, appointments, packages) have comprehensive RLS

### Data Protection
- Sensitive data encrypted at rest
- Secrets managed through Supabase Vault
- Audit logging for authentication events

## Maintenance and Monitoring

### Schema Migrations
- Tracked in respective `schema_migrations` tables
- Separate migration tracking for auth, realtime, and storage

### Analytics and Reporting
- Built-in analytics tables for packages, forms, and user activity
- Revenue tracking and business intelligence support

### Backup and Recovery
- Standard Supabase backup procedures apply
- Point-in-time recovery available
- Cross-region replication for high availability

---

*Last Updated: February 2025*
*Database Version: PostgreSQL with Supabase Extensions*
\`\`\`

Now let me also create a quick reference guide for the most commonly used tables:
