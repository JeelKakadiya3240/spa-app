# Database Quick Reference Guide

## Most Important Tables for Development

### Core Business Tables

#### Locations
\`\`\`sql
-- Get all active locations
SELECT * FROM locations WHERE is_active = true;

-- Get location with rooms and equipment
SELECT l.*, 
       json_agg(DISTINCT r.*) as rooms,
       json_agg(DISTINCT e.*) as equipment
FROM locations l
LEFT JOIN rooms r ON l.id = r.location_id
LEFT JOIN equipment_inventory ei ON l.id = ei.location_id
LEFT JOIN equipment e ON ei.equipment_id = e.id
WHERE l.is_active = true
GROUP BY l.id;
\`\`\`

#### Treatments
\`\`\`sql
-- Get treatments available at a location
SELECT t.*, lt.price, lt.duration_minutes, lt.is_active as available
FROM treatments t
JOIN location_treatments lt ON t.id = lt.treatment_id
WHERE lt.location_id = ? AND lt.is_active = true;

-- Get treatment requirements
SELECT t.name,
       json_agg(DISTINCT jsonb_build_object(
         'room_type', rt.name,
         'required', trr.is_required,
         'preferred', trr.is_preferred
       )) as room_requirements,
       json_agg(DISTINCT jsonb_build_object(
         'equipment', e.name,
         'required', ter.is_required,
         'quantity', ter.quantity_required
       )) as equipment_requirements
FROM treatments t
LEFT JOIN treatment_room_requirements trr ON t.id = trr.treatment_id
LEFT JOIN room_types rt ON trr.room_type_id = rt.id
LEFT JOIN treatment_equipment_requirements ter ON t.id = ter.treatment_id
LEFT JOIN equipment e ON ter.equipment_id = e.id
WHERE t.id = ?
GROUP BY t.id, t.name;
\`\`\`

#### Appointments
\`\`\`sql
-- Get appointments with full details
SELECT a.*,
       c.first_name, c.last_name, c.email,
       l.name as location_name,
       json_agg(DISTINCT t.*) as treatments
FROM appointments a
JOIN client_profiles c ON a.client_id = c.id
JOIN locations l ON a.location_id = l.id
LEFT JOIN appointment_treatments at ON a.id = at.appointment_id
LEFT JOIN treatments t ON at.treatment_id = t.id
GROUP BY a.id, c.first_name, c.last_name, c.email, l.name;
\`\`\`

#### Room Availability
\`\`\`sql
-- Check room availability for a time slot
SELECT r.*, rt.name as room_type_name, rt.color
FROM rooms r
JOIN room_types rt ON r.room_type_id = rt.id
WHERE r.location_id = ?
  AND r.is_active = true
  AND NOT EXISTS (
    SELECT 1 FROM room_bookings rb
    WHERE rb.room_id = r.id
      AND rb.status = 'confirmed'
      AND (
        (rb.start_time <= ? AND rb.end_time > ?) OR
        (rb.start_time < ? AND rb.end_time >= ?)
      )
  );
\`\`\`

### Package System

#### Client Packages
\`\`\`sql
-- Get client's active packages
SELECT cp.*, p.name, p.description,
       ps.sessions_remaining,
       ps.expiration_date
FROM client_packages cp
JOIN packages p ON cp.package_id = p.id
JOIN package_sessions ps ON cp.id = ps.client_package_id
WHERE cp.client_id = ?
  AND cp.status = 'active'
  AND ps.sessions_remaining > 0
  AND (ps.expiration_date IS NULL OR ps.expiration_date > NOW());
\`\`\`

### User Management

#### Staff by Location
\`\`\`sql
-- Get staff assigned to a location
SELECT up.*, ula.role, ula.assigned_at
FROM user_profiles up
JOIN user_location_assignments ula ON up.id = ula.user_id
WHERE ula.location_id = ?
  AND ula.is_active = true
  AND up.is_active = true;
\`\`\`

## Common Query Patterns

### Availability Checking
\`\`\`sql
-- Template for checking resource availability
WITH time_slots AS (
  SELECT generate_series(
    ?::timestamp,
    ?::timestamp,
    interval '30 minutes'
  ) as slot_time
),
available_slots AS (
  SELECT ts.slot_time,
         r.id as room_id,
         r.name as room_name
  FROM time_slots ts
  CROSS JOIN rooms r
  WHERE r.location_id = ?
    AND r.is_active = true
    AND NOT EXISTS (
      SELECT 1 FROM room_bookings rb
      WHERE rb.room_id = r.id
        AND rb.status = 'confirmed'
        AND rb.start_time <= ts.slot_time
        AND rb.end_time > ts.slot_time
    )
)
SELECT * FROM available_slots
ORDER BY slot_time, room_name;
\`\`\`

### Revenue Reporting
\`\`\`sql
-- Daily revenue by location
SELECT l.name,
       DATE(a.appointment_date) as date,
       SUM(a.total_amount) as daily_revenue,
       COUNT(a.id) as appointment_count
FROM appointments a
JOIN locations l ON a.location_id = l.id
WHERE a.status = 'completed'
  AND a.appointment_date >= ?
  AND a.appointment_date <= ?
GROUP BY l.id, l.name, DATE(a.appointment_date)
ORDER BY date DESC, daily_revenue DESC;
\`\`\`

### Client Analytics
\`\`\`sql
-- Client visit frequency
SELECT c.id,
       c.first_name,
       c.last_name,
       COUNT(a.id) as total_visits,
       MAX(a.appointment_date) as last_visit,
       AVG(a.total_amount) as avg_spend
FROM client_profiles c
LEFT JOIN appointments a ON c.id = a.client_id
WHERE a.status = 'completed'
GROUP BY c.id, c.first_name, c.last_name
HAVING COUNT(a.id) > 0
ORDER BY total_visits DESC;
\`\`\`

## Important Constraints and Business Rules

### Appointment Constraints
- Appointments cannot overlap for the same room
- Equipment must be available for the appointment duration
- Staff must be assigned and available
- Client must have valid package sessions or payment

### Package Rules
- Sessions have expiration dates
- Sessions can only be used at assigned locations
- Package renewals create new session records

### Location Rules
- Each location has its own treatment pricing
- Equipment inventory is location-specific
- Staff can be assigned to multiple locations

### Security Rules
- Clients can only see their own data
- Staff can see data for their assigned locations
- Admins have full access with audit logging

## Performance Tips

1. **Always filter by location_id first** - Most queries should start with location
2. **Use date ranges** - Always limit date queries to reasonable ranges
3. **Index on status fields** - Most tables have status columns that should be indexed
4. **Use EXISTS instead of IN** - For subqueries, EXISTS is usually faster
5. **Batch operations** - Use bulk inserts/updates when possible

## Common Gotchas

1. **Timezone handling** - Always use timestamptz and be explicit about timezones
2. **Soft deletes** - Many tables use is_active flags instead of actual deletes
3. **RLS policies** - Remember that RLS affects all queries, including admin operations
4. **UUID vs Integer** - All IDs are UUIDs, not auto-incrementing integers
5. **JSON aggregation** - Be careful with NULL values in JSON aggregations

---

*This quick reference covers the most commonly used patterns in the JSO SPA booking system.*
\`\`\`

I've created comprehensive documentation that captures all the database schema information you provided. This will serve as our reference for:

1. **Complete schema overview** - All tables, relationships, and constraints
2. **Security model** - RLS policies and access patterns  
3. **Common query patterns** - Frequently used SQL patterns
4. **Performance considerations** - Indexing and optimization tips
5. **Business rules** - Important constraints and logic

This documentation will help us maintain consistency and make informed decisions when updating the database structure or writing new queries.
