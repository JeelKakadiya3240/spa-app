// Comprehensive sample data for the JSO Spa Management System

export interface ClientProfile {
  id: string
  email: string
  phone?: string
  first_name?: string
  last_name?: string
  full_name?: string
  membership_number?: string
  qr_code?: string
  date_of_birth?: string
  preferred_location_id?: string
  created_at: string
  updated_at: string
  is_active: boolean
  address?: string
  emergency_contact?: string
  notes?: string
  last_visit?: string
  total_visits?: number
}

export interface ClientPackage {
  id: string
  client_id: string
  package_name: string
  sessions_total: number
  sessions_used: number
  sessions_remaining: number
  purchase_date: string
  expiry_date?: string
  is_active: boolean
  amount_paid: number
  package_type: string
  location_name?: string
}

export interface ClientAppointment {
  id: string
  client_id: string
  appointment_date: string
  treatment_name: string
  status: string
  notes?: string
  duration_minutes?: number
  staff_name?: string
  location_name?: string
  amount_charged?: number
}

export interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  is_active: boolean
}

export interface Treatment {
  id: string
  name: string
  description?: string
  duration_minutes: number
  base_price: number
  category: string
  is_active: boolean
  location_ids: string[]
}

export interface Staff {
  id: string
  full_name: string
  email: string
  role: string
  specialties: string[]
  location_ids: string[]
  is_active: boolean
  phone?: string
}

export interface Product {
  id: string
  name: string
  description?: string
  category: string
  price: number
  cost: number
  stock_quantity: number
  low_stock_threshold: number
  sku: string
  is_active: boolean
  location_ids: string[]
}

// Sample Clients Data
export const getSampleClients = (): ClientProfile[] => [
  {
    id: "1",
    email: "sarah.johnson@email.com",
    phone: "(555) 123-4567",
    first_name: "Sarah",
    last_name: "Johnson",
    full_name: "Sarah Johnson",
    membership_number: "MEM001",
    qr_code: "QR001",
    date_of_birth: "1985-03-15",
    preferred_location_id: "1",
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-01-15T10:00:00Z",
    is_active: true,
    address: "123 Main St, City, State 12345",
    emergency_contact: "John Johnson - (555) 987-6543",
    notes:
      "Prefers morning appointments. VIP client with premium package preferences. Sensitive skin - use gentle products only.",
    last_visit: "2024-01-10T14:30:00Z",
    total_visits: 12,
  },
  {
    id: "2",
    email: "mike.chen@email.com",
    phone: "(555) 234-5678",
    first_name: "Mike",
    last_name: "Chen",
    full_name: "Mike Chen",
    membership_number: "MEM002",
    qr_code: "QR002",
    date_of_birth: "1990-07-22",
    preferred_location_id: "2",
    created_at: "2024-01-10T09:00:00Z",
    updated_at: "2024-01-10T09:00:00Z",
    is_active: true,
    address: "456 Oak Ave, City, State 12345",
    emergency_contact: "Lisa Chen - (555) 876-5432",
    notes:
      "Allergic to certain products - check treatment notes before each session. Prefers male therapists when available.",
    last_visit: "2024-01-08T16:00:00Z",
    total_visits: 8,
  },
  {
    id: "3",
    email: "emma.davis@email.com",
    phone: "(555) 345-6789",
    first_name: "Emma",
    last_name: "Davis",
    full_name: "Emma Davis",
    membership_number: "MEM003",
    qr_code: "QR003",
    date_of_birth: "1988-11-30",
    preferred_location_id: "1",
    created_at: "2024-01-05T11:00:00Z",
    updated_at: "2024-01-05T11:00:00Z",
    is_active: true,
    address: "789 Pine St, City, State 12345",
    emergency_contact: "David Davis - (555) 765-4321",
    notes:
      "VIP client - premium packages. Prefers advanced treatments and latest technology. Regular monthly maintenance schedule.",
    last_visit: "2024-01-12T13:00:00Z",
    total_visits: 25,
  },
  {
    id: "4",
    email: "alex.wilson@email.com",
    phone: "(555) 456-7890",
    first_name: "Alex",
    last_name: "Wilson",
    full_name: "Alex Wilson",
    membership_number: "MEM004",
    qr_code: "QR004",
    date_of_birth: "1992-05-18",
    preferred_location_id: "2",
    created_at: "2023-12-20T08:00:00Z",
    updated_at: "2023-12-20T08:00:00Z",
    is_active: false,
    address: "321 Elm St, City, State 12345",
    emergency_contact: "Sam Wilson - (555) 654-3210",
    notes:
      "Account suspended - payment issues. Contact billing department before reactivation. Had good results with laser treatments.",
    last_visit: "2023-12-15T10:00:00Z",
    total_visits: 3,
  },
  {
    id: "5",
    email: "jessica.brown@email.com",
    phone: "(555) 567-8901",
    first_name: "Jessica",
    last_name: "Brown",
    full_name: "Jessica Brown",
    membership_number: "MEM005",
    qr_code: "QR005",
    date_of_birth: "1987-09-12",
    preferred_location_id: "1",
    created_at: "2024-01-01T12:00:00Z",
    updated_at: "2024-01-01T12:00:00Z",
    is_active: true,
    address: "654 Maple Dr, City, State 12345",
    emergency_contact: "Tom Brown - (555) 543-2109",
    notes:
      "Regular monthly appointments. Prefers consistent scheduling and same staff member. Excellent client referral source.",
    last_visit: "2024-01-09T15:30:00Z",
    total_visits: 15,
  },
  {
    id: "6",
    email: "david.martinez@email.com",
    phone: "(555) 678-9012",
    first_name: "David",
    last_name: "Martinez",
    full_name: "David Martinez",
    membership_number: "MEM006",
    qr_code: "QR006",
    date_of_birth: "1983-12-08",
    preferred_location_id: "3",
    created_at: "2023-11-15T14:00:00Z",
    updated_at: "2023-11-15T14:00:00Z",
    is_active: true,
    address: "987 Cedar Ln, City, State 12345",
    emergency_contact: "Maria Martinez - (555) 432-1098",
    notes:
      "Corporate client - company wellness program. Prefers afternoon appointments. Interested in stress relief treatments.",
    last_visit: "2024-01-05T17:00:00Z",
    total_visits: 6,
  },
]

// Sample Locations Data
export const getSampleLocations = (): Location[] => [
  {
    id: "1",
    name: "Downtown Spa",
    slug: "downtown-spa",
    address: "123 Main St, Downtown, City 12345",
    phone: "(555) 111-2222",
    is_active: true,
  },
  {
    id: "2",
    name: "Uptown Wellness",
    slug: "uptown-wellness",
    address: "456 Oak Ave, Uptown, City 12345",
    phone: "(555) 333-4444",
    is_active: true,
  },
  {
    id: "3",
    name: "West Side Clinic",
    slug: "west-side-clinic",
    address: "789 Pine St, West Side, City 12345",
    phone: "(555) 555-6666",
    is_active: true,
  },
]

// Sample Packages Data
export const getSamplePackages = (clientId?: string): ClientPackage[] => {
  const allPackages: ClientPackage[] = [
    {
      id: "pkg1",
      client_id: "1",
      package_name: "Wellness Essentials Package",
      sessions_total: 10,
      sessions_used: 4,
      sessions_remaining: 6,
      purchase_date: "2024-01-15T10:00:00Z",
      expiry_date: "2024-07-15T23:59:59Z",
      is_active: true,
      amount_paid: 899.99,
      package_type: "wellness",
      location_name: "Downtown Spa",
    },
    {
      id: "pkg2",
      client_id: "1",
      package_name: "Premium Facial Series",
      sessions_total: 6,
      sessions_used: 6,
      sessions_remaining: 0,
      purchase_date: "2023-11-01T10:00:00Z",
      expiry_date: "2024-05-01T23:59:59Z",
      is_active: false,
      amount_paid: 599.99,
      package_type: "facial",
      location_name: "Downtown Spa",
    },
    {
      id: "pkg3",
      client_id: "2",
      package_name: "Laser Hair Removal Package",
      sessions_total: 8,
      sessions_used: 3,
      sessions_remaining: 5,
      purchase_date: "2024-01-08T14:00:00Z",
      expiry_date: "2024-08-08T23:59:59Z",
      is_active: true,
      amount_paid: 1299.99,
      package_type: "laser",
      location_name: "Uptown Wellness",
    },
    {
      id: "pkg4",
      client_id: "3",
      package_name: "VIP Ultimate Experience",
      sessions_total: 15,
      sessions_used: 8,
      sessions_remaining: 7,
      purchase_date: "2023-12-01T11:00:00Z",
      expiry_date: "2024-12-01T23:59:59Z",
      is_active: true,
      amount_paid: 2499.99,
      package_type: "vip",
      location_name: "Downtown Spa",
    },
    {
      id: "pkg5",
      client_id: "3",
      package_name: "Advanced Anti-Aging Series",
      sessions_total: 12,
      sessions_used: 12,
      sessions_remaining: 0,
      purchase_date: "2023-08-15T09:00:00Z",
      expiry_date: "2024-02-15T23:59:59Z",
      is_active: false,
      amount_paid: 1899.99,
      package_type: "anti-aging",
      location_name: "Downtown Spa",
    },
    {
      id: "pkg6",
      client_id: "5",
      package_name: "Monthly Maintenance Package",
      sessions_total: 4,
      sessions_used: 2,
      sessions_remaining: 2,
      purchase_date: "2024-01-01T12:00:00Z",
      expiry_date: "2024-04-01T23:59:59Z",
      is_active: true,
      amount_paid: 399.99,
      package_type: "maintenance",
      location_name: "Downtown Spa",
    },
    {
      id: "pkg7",
      client_id: "6",
      package_name: "Corporate Wellness Package",
      sessions_total: 6,
      sessions_used: 2,
      sessions_remaining: 4,
      purchase_date: "2023-11-20T15:00:00Z",
      expiry_date: "2024-05-20T23:59:59Z",
      is_active: true,
      amount_paid: 699.99,
      package_type: "corporate",
      location_name: "West Side Clinic",
    },
  ]

  return clientId ? allPackages.filter((pkg) => pkg.client_id === clientId) : allPackages
}

// Sample Appointments Data
export const getSampleAppointments = (clientId?: string): ClientAppointment[] => {
  const allAppointments: ClientAppointment[] = [
    {
      id: "apt1",
      client_id: "1",
      appointment_date: "2024-01-10T14:30:00Z",
      treatment_name: "Deep Cleansing Facial",
      status: "completed",
      notes:
        "Client very satisfied with results. Recommended follow-up in 4 weeks. Used gentle products due to sensitive skin.",
      duration_minutes: 90,
      staff_name: "Maria Rodriguez",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt2",
      client_id: "1",
      appointment_date: "2024-01-25T10:00:00Z",
      treatment_name: "Relaxation Massage",
      status: "scheduled",
      notes: "Client requested same therapist as last time. Prefers medium pressure.",
      duration_minutes: 60,
      staff_name: "James Wilson",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt3",
      client_id: "1",
      appointment_date: "2023-12-15T16:00:00Z",
      treatment_name: "Hydrating Facial",
      status: "completed",
      notes: "First session of wellness package. Client loved the experience. Skin responded well to treatment.",
      duration_minutes: 75,
      staff_name: "Sarah Kim",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt4",
      client_id: "2",
      appointment_date: "2024-01-08T16:00:00Z",
      treatment_name: "Laser Hair Removal - Legs",
      status: "completed",
      notes: "Session 3 of 8. Good progress, minimal discomfort. Client tolerating treatment well.",
      duration_minutes: 45,
      staff_name: "Dr. Amanda Chen",
      location_name: "Uptown Wellness",
      amount_charged: 0.0,
    },
    {
      id: "apt5",
      client_id: "2",
      appointment_date: "2024-01-22T15:30:00Z",
      treatment_name: "Laser Hair Removal - Legs",
      status: "scheduled",
      notes: "Session 4 of 8. Continue with same settings. Client prefers afternoon appointments.",
      duration_minutes: 45,
      staff_name: "Dr. Amanda Chen",
      location_name: "Uptown Wellness",
      amount_charged: 0.0,
    },
    {
      id: "apt6",
      client_id: "3",
      appointment_date: "2024-01-12T13:00:00Z",
      treatment_name: "VIP Diamond Facial",
      status: "completed",
      notes: "Premium treatment with latest technology. Excellent results. Client very pleased with VIP experience.",
      duration_minutes: 120,
      staff_name: "Isabella Martinez",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt7",
      client_id: "3",
      appointment_date: "2024-01-28T14:00:00Z",
      treatment_name: "Advanced Microneedling",
      status: "scheduled",
      notes: "VIP package session. Use premium serum. Client interested in anti-aging benefits.",
      duration_minutes: 90,
      staff_name: "Dr. Michael Thompson",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt8",
      client_id: "4",
      appointment_date: "2023-12-15T10:00:00Z",
      treatment_name: "Basic Facial",
      status: "completed",
      notes: "Last appointment before account suspension. Good treatment results.",
      duration_minutes: 60,
      staff_name: "Maria Rodriguez",
      location_name: "Uptown Wellness",
      amount_charged: 85.0,
    },
    {
      id: "apt9",
      client_id: "5",
      appointment_date: "2024-01-09T15:30:00Z",
      treatment_name: "Monthly Maintenance Facial",
      status: "completed",
      notes: "Regular monthly appointment. Skin looking great. Client very consistent with care routine.",
      duration_minutes: 60,
      staff_name: "Sarah Kim",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt10",
      client_id: "5",
      appointment_date: "2024-02-09T15:30:00Z",
      treatment_name: "Monthly Maintenance Facial",
      status: "scheduled",
      notes: "Regular monthly appointment scheduled. Continue with current routine.",
      duration_minutes: 60,
      staff_name: "Sarah Kim",
      location_name: "Downtown Spa",
      amount_charged: 0.0,
    },
    {
      id: "apt11",
      client_id: "6",
      appointment_date: "2024-01-05T17:00:00Z",
      treatment_name: "Stress Relief Massage",
      status: "completed",
      notes: "Corporate wellness session. Client reported high stress levels. Recommended regular sessions.",
      duration_minutes: 60,
      staff_name: "James Wilson",
      location_name: "West Side Clinic",
      amount_charged: 0.0,
    },
    {
      id: "apt12",
      client_id: "6",
      appointment_date: "2024-01-19T17:30:00Z",
      treatment_name: "Deep Tissue Massage",
      status: "scheduled",
      notes: "Follow-up corporate wellness session. Focus on neck and shoulder tension.",
      duration_minutes: 75,
      staff_name: "James Wilson",
      location_name: "West Side Clinic",
      amount_charged: 0.0,
    },
  ]

  return clientId ? allAppointments.filter((apt) => apt.client_id === clientId) : allAppointments
}

// Sample Treatments Data
export const getSampleTreatments = (): Treatment[] => [
  {
    id: "t1",
    name: "Deep Cleansing Facial",
    description: "Comprehensive facial treatment for deep pore cleansing and skin rejuvenation",
    duration_minutes: 90,
    base_price: 150.0,
    category: "Facial",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
  {
    id: "t2",
    name: "Laser Hair Removal",
    description: "Professional laser hair removal treatment for long-lasting results",
    duration_minutes: 45,
    base_price: 200.0,
    category: "Laser",
    is_active: true,
    location_ids: ["2", "3"],
  },
  {
    id: "t3",
    name: "Relaxation Massage",
    description: "Full body relaxation massage to reduce stress and tension",
    duration_minutes: 60,
    base_price: 120.0,
    category: "Massage",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
  {
    id: "t4",
    name: "VIP Diamond Facial",
    description: "Premium facial treatment with diamond microdermabrasion and luxury serums",
    duration_minutes: 120,
    base_price: 300.0,
    category: "VIP",
    is_active: true,
    location_ids: ["1"],
  },
  {
    id: "t5",
    name: "Advanced Microneedling",
    description: "Professional microneedling treatment for skin texture improvement",
    duration_minutes: 90,
    base_price: 250.0,
    category: "Advanced",
    is_active: true,
    location_ids: ["1", "2"],
  },
]

// Sample Staff Data
export const getSampleStaff = (): Staff[] => [
  {
    id: "s1",
    full_name: "Maria Rodriguez",
    email: "maria.rodriguez@jsospa.com",
    role: "Senior Aesthetician",
    specialties: ["Facials", "Skin Analysis", "Anti-Aging Treatments"],
    location_ids: ["1", "2"],
    is_active: true,
    phone: "(555) 111-1111",
  },
  {
    id: "s2",
    full_name: "Dr. Amanda Chen",
    email: "amanda.chen@jsospa.com",
    role: "Medical Director",
    specialties: ["Laser Treatments", "Medical Aesthetics", "Injectables"],
    location_ids: ["2", "3"],
    is_active: true,
    phone: "(555) 222-2222",
  },
  {
    id: "s3",
    full_name: "James Wilson",
    email: "james.wilson@jsospa.com",
    role: "Licensed Massage Therapist",
    specialties: ["Deep Tissue Massage", "Relaxation Massage", "Sports Massage"],
    location_ids: ["1", "3"],
    is_active: true,
    phone: "(555) 333-3333",
  },
  {
    id: "s4",
    full_name: "Sarah Kim",
    email: "sarah.kim@jsospa.com",
    role: "Aesthetician",
    specialties: ["Facials", "Chemical Peels", "Microdermabrasion"],
    location_ids: ["1"],
    is_active: true,
    phone: "(555) 444-4444",
  },
  {
    id: "s5",
    full_name: "Isabella Martinez",
    email: "isabella.martinez@jsospa.com",
    role: "VIP Specialist",
    specialties: ["VIP Services", "Premium Treatments", "Client Relations"],
    location_ids: ["1"],
    is_active: true,
    phone: "(555) 555-5555",
  },
  {
    id: "s6",
    full_name: "Dr. Michael Thompson",
    email: "michael.thompson@jsospa.com",
    role: "Dermatologist",
    specialties: ["Medical Dermatology", "Cosmetic Procedures", "Skin Cancer Screening"],
    location_ids: ["1", "2"],
    is_active: true,
    phone: "(555) 666-6666",
  },
]

// Sample Products Data
export const getSampleProducts = (): Product[] => [
  {
    id: "p1",
    name: "Premium Hydrating Serum",
    description: "Advanced hydrating serum with hyaluronic acid and peptides",
    category: "Skincare",
    price: 89.99,
    cost: 35.0,
    stock_quantity: 45,
    low_stock_threshold: 10,
    sku: "SKU-HYD-001",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
  {
    id: "p2",
    name: "Vitamin C Brightening Cream",
    description: "Brightening cream with vitamin C and antioxidants",
    category: "Skincare",
    price: 65.99,
    cost: 25.0,
    stock_quantity: 32,
    low_stock_threshold: 15,
    sku: "SKU-VIT-002",
    is_active: true,
    location_ids: ["1", "2"],
  },
  {
    id: "p3",
    name: "Gentle Cleansing Foam",
    description: "Gentle foaming cleanser for all skin types",
    category: "Skincare",
    price: 34.99,
    cost: 12.0,
    stock_quantity: 78,
    low_stock_threshold: 20,
    sku: "SKU-CLN-003",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
  {
    id: "p4",
    name: "Luxury Face Mask Set",
    description: "Set of 3 premium face masks for different skin concerns",
    category: "Skincare",
    price: 125.99,
    cost: 45.0,
    stock_quantity: 18,
    low_stock_threshold: 5,
    sku: "SKU-MSK-004",
    is_active: true,
    location_ids: ["1"],
  },
  {
    id: "p5",
    name: "Aromatherapy Massage Oil",
    description: "Relaxing massage oil with essential oils",
    category: "Massage",
    price: 42.99,
    cost: 15.0,
    stock_quantity: 25,
    low_stock_threshold: 8,
    sku: "SKU-OIL-005",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
  {
    id: "p6",
    name: "Professional Sunscreen SPF 50",
    description: "Broad spectrum sunscreen for daily protection",
    category: "Skincare",
    price: 38.99,
    cost: 14.0,
    stock_quantity: 5,
    low_stock_threshold: 10,
    sku: "SKU-SUN-006",
    is_active: true,
    location_ids: ["1", "2", "3"],
  },
]

// Export all sample data functions
export const getAllSampleData = () => ({
  clients: getSampleClients(),
  locations: getSampleLocations(),
  packages: getSamplePackages(),
  appointments: getSampleAppointments(),
  treatments: getSampleTreatments(),
  staff: getSampleStaff(),
  products: getSampleProducts(),
})
