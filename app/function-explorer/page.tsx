"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Users,
  MapPin,
  Calendar,
  Package,
  Building,
  UserCheck,
  Wrench,
  BarChart3,
  Activity,
  Search,
  Eye,
  Play,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Code,
  Database,
} from "lucide-react"
import { toast } from "sonner"

interface SystemFunction {
  name: string
  category: string
  description: string
  status: "available" | "partial" | "missing"
  endpoint?: string
  method?: string
  parameters?: string[]
  returns?: string
  example?: string
  component?: string
  file?: string
}

export default function FunctionExplorerPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedStatus, setSelectedStatus] = useState("all")

  // Comprehensive function catalog
  const systemFunctions: SystemFunction[] = [
    // User Management Functions
    {
      name: "getAllUsers",
      category: "User Management",
      description: "Fetch all users including deactivated ones for admin purposes",
      status: "available",
      endpoint: "/api/users",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, users: UserProfile[], error?: string }",
      example: "const users = await getAllUsers()",
      file: "lib/user.ts",
    },
    {
      name: "createUser",
      category: "User Management",
      description: "Create a new user with profile and location assignments",
      status: "available",
      endpoint: "/api/users",
      method: "POST",
      parameters: ["userData: CreateUserData"],
      returns: "{ success: boolean, user?: UserProfile, error?: string }",
      example: "const result = await createUser({ email: 'user@example.com', role: 'staff' })",
      file: "lib/user.ts",
    },
    {
      name: "updateUser",
      category: "User Management",
      description: "Update user profile and location assignments",
      status: "available",
      endpoint: "/api/users",
      method: "PUT",
      parameters: ["userId: string", "updates: UpdateUserData"],
      returns: "{ success: boolean, user?: UserWithLocations, error?: string }",
      example: "const result = await updateUser('user-id', { role: 'admin' })",
      file: "lib/user.ts",
    },
    {
      name: "deactivateUser",
      category: "User Management",
      description: "Deactivate a user account (soft delete)",
      status: "available",
      endpoint: "/api/users/deactivate",
      method: "POST",
      parameters: ["userId: string", "deactivatedBy: string"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await deactivateUser('user-id', 'admin-id')",
      file: "lib/user.ts",
    },
    {
      name: "reactivateUser",
      category: "User Management",
      description: "Reactivate a previously deactivated user",
      status: "available",
      endpoint: "/api/users/reactivate",
      method: "POST",
      parameters: ["userId: string", "reactivatedBy: string"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await reactivateUser('user-id', 'admin-id')",
      file: "lib/user.ts",
    },
    {
      name: "getUserEffectiveLocations",
      category: "User Management",
      description: "Get all locations a user has access to",
      status: "available",
      endpoint: "/api/users/locations",
      method: "GET",
      parameters: ["userId: string"],
      returns: "{ success: boolean, locations?: EffectiveLocation[], error?: string }",
      example: "const locations = await getUserEffectiveLocations('user-id')",
      file: "lib/user.ts",
    },
    {
      name: "assignUserToLocation",
      category: "User Management",
      description: "Assign a user to a specific location",
      status: "available",
      endpoint: "/api/users/locations/assign",
      method: "POST",
      parameters: ["userId: string", "locationId: string", "assignerId?: string"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await assignUserToLocation('user-id', 'location-id')",
      file: "lib/user.ts",
    },
    {
      name: "removeUserFromLocation",
      category: "User Management",
      description: "Remove a user from a specific location",
      status: "available",
      endpoint: "/api/users/locations/remove",
      method: "POST",
      parameters: ["userId: string", "locationId: string"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await removeUserFromLocation('user-id', 'location-id')",
      file: "lib/user.ts",
    },

    // Location Management Functions
    {
      name: "getAllLocations",
      category: "Location Management",
      description: "Fetch all active locations",
      status: "available",
      endpoint: "/api/locations",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, locations?: Location[], error?: string }",
      example: "const locations = await getAllLocations()",
      file: "lib/locations.ts",
    },
    {
      name: "createLocation",
      category: "Location Management",
      description: "Create a new spa location",
      status: "available",
      endpoint: "/api/locations",
      method: "POST",
      parameters: ["locationData: CreateLocationData"],
      returns: "{ success: boolean, location?: Location, error?: string }",
      example: "const result = await createLocation({ name: 'Downtown Spa', city: 'NYC' })",
      file: "lib/locations.ts",
    },
    {
      name: "updateLocation",
      category: "Location Management",
      description: "Update location information",
      status: "available",
      endpoint: "/api/locations",
      method: "PUT",
      parameters: ["locationId: string", "updates: UpdateLocationData"],
      returns: "{ success: boolean, location?: Location, error?: string }",
      example: "const result = await updateLocation('loc-id', { phone: '555-0123' })",
      file: "lib/locations.ts",
    },
    {
      name: "getLocationStaff",
      category: "Location Management",
      description: "Get all staff members assigned to a location",
      status: "available",
      endpoint: "/api/locations/staff",
      method: "GET",
      parameters: ["locationId: string", "includeFormer?: boolean"],
      returns: "UserProfile[]",
      example: "const staff = await getLocationStaff('location-id')",
      file: "lib/locations.ts",
    },

    // Client Management Functions
    {
      name: "getAllClients",
      category: "Client Management",
      description: "Fetch all client profiles",
      status: "available",
      endpoint: "/api/clients",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, clients?: ClientProfile[], error?: string }",
      example: "const clients = await getAllClients()",
      file: "lib/client-auth.ts",
    },
    {
      name: "createClient",
      category: "Client Management",
      description: "Create a new client profile",
      status: "available",
      endpoint: "/api/clients",
      method: "POST",
      parameters: ["clientData: CreateClientData"],
      returns: "{ success: boolean, client?: ClientProfile, error?: string }",
      example: "const result = await createClient({ first_name: 'John', email: 'john@example.com' })",
      file: "lib/client-auth.ts",
    },
    {
      name: "updateClient",
      category: "Client Management",
      description: "Update client profile information",
      status: "available",
      endpoint: "/api/clients",
      method: "PUT",
      parameters: ["clientId: string", "updates: UpdateClientData"],
      returns: "{ success: boolean, client?: ClientProfile, error?: string }",
      example: "const result = await updateClient('client-id', { phone: '555-0124' })",
      file: "lib/client-auth.ts",
    },
    {
      name: "searchClients",
      category: "Client Management",
      description: "Search clients by name, email, or phone",
      status: "available",
      endpoint: "/api/clients/search",
      method: "GET",
      parameters: ["query: string"],
      returns: "ClientProfile[]",
      example: "const clients = await searchClients('john')",
      file: "lib/client-auth.ts",
    },

    // Treatment Management Functions
    {
      name: "getAllTreatments",
      category: "Treatment Management",
      description: "Fetch all available treatments",
      status: "available",
      endpoint: "/api/treatments",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, treatments?: Treatment[], error?: string }",
      example: "const treatments = await getAllTreatments()",
      file: "lib/treatments.ts",
    },
    {
      name: "createTreatment",
      category: "Treatment Management",
      description: "Create a new treatment",
      status: "available",
      endpoint: "/api/treatments",
      method: "POST",
      parameters: ["treatmentData: CreateTreatmentData"],
      returns: "{ success: boolean, treatment?: Treatment, error?: string }",
      example: "const result = await createTreatment({ name: 'Facial', duration: 60 })",
      file: "lib/treatments.ts",
    },
    {
      name: "getTreatmentCategories",
      category: "Treatment Management",
      description: "Fetch all treatment categories",
      status: "available",
      endpoint: "/api/treatment-categories",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, categories?: TreatmentCategory[], error?: string }",
      example: "const categories = await getTreatmentCategories()",
      file: "lib/categories.ts",
    },
    {
      name: "getTreatmentsByLocation",
      category: "Treatment Management",
      description: "Get treatments available at a specific location",
      status: "available",
      endpoint: "/api/treatments/location",
      method: "GET",
      parameters: ["locationId: string"],
      returns: "Treatment[]",
      example: "const treatments = await getTreatmentsByLocation('location-id')",
      file: "lib/treatments.ts",
    },

    // Booking System Functions
    {
      name: "getAllAppointments",
      category: "Booking System",
      description: "Fetch all appointments",
      status: "available",
      endpoint: "/api/appointments",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, appointments?: Appointment[], error?: string }",
      example: "const appointments = await getAllAppointments()",
      file: "lib/appointments.ts",
    },
    {
      name: "createAppointment",
      category: "Booking System",
      description: "Create a new appointment",
      status: "available",
      endpoint: "/api/appointments",
      method: "POST",
      parameters: ["appointmentData: CreateAppointmentData"],
      returns: "{ success: boolean, appointment?: Appointment, error?: string }",
      example: "const result = await createAppointment({ client_id: 'client-id', treatment_id: 'treatment-id' })",
      file: "lib/appointments.ts",
    },
    {
      name: "getRoomBookings",
      category: "Booking System",
      description: "Fetch all room bookings",
      status: "available",
      endpoint: "/api/room-bookings",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, bookings?: RoomBooking[], error?: string }",
      example: "const bookings = await getRoomBookings()",
      file: "lib/room-bookings.ts",
    },
    {
      name: "createRoomBooking",
      category: "Booking System",
      description: "Create a new room booking",
      status: "available",
      endpoint: "/api/room-bookings",
      method: "POST",
      parameters: ["bookingData: CreateRoomBookingData"],
      returns: "{ success: boolean, booking?: RoomBooking, error?: string }",
      example: "const result = await createRoomBooking({ room_id: 'room-id', start_time: '2024-01-01T10:00:00Z' })",
      file: "lib/room-bookings.ts",
    },
    {
      name: "checkRoomAvailability",
      category: "Booking System",
      description: "Check room availability for a time slot",
      status: "available",
      endpoint: "/api/room-bookings/availability",
      method: "GET",
      parameters: ["startTime: string", "endTime: string", "roomId?: string"],
      returns: "{ available: boolean, conflicts?: RoomBooking[] }",
      example: "const availability = await checkRoomAvailability('2024-01-01T10:00:00Z', '2024-01-01T11:00:00Z')",
      file: "lib/room-bookings.ts",
    },

    // Room Management Functions
    {
      name: "getAllRooms",
      category: "Room Management",
      description: "Fetch all rooms",
      status: "available",
      endpoint: "/api/rooms",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, rooms?: Room[], error?: string }",
      example: "const rooms = await getAllRooms()",
      file: "lib/rooms.ts",
    },
    {
      name: "createRoom",
      category: "Room Management",
      description: "Create a new room",
      status: "available",
      endpoint: "/api/rooms",
      method: "POST",
      parameters: ["roomData: CreateRoomData"],
      returns: "{ success: boolean, room?: Room, error?: string }",
      example: "const result = await createRoom({ name: 'Treatment Room 1', location_id: 'loc-id' })",
      file: "lib/rooms.ts",
    },
    {
      name: "getRoomTypes",
      category: "Room Management",
      description: "Fetch all room types",
      status: "available",
      endpoint: "/api/room-types",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, roomTypes?: RoomType[], error?: string }",
      example: "const roomTypes = await getRoomTypes()",
      file: "lib/rooms.ts",
    },
    {
      name: "getRoomsByLocation",
      category: "Room Management",
      description: "Get all rooms at a specific location",
      status: "available",
      endpoint: "/api/rooms/location",
      method: "GET",
      parameters: ["locationId: string"],
      returns: "Room[]",
      example: "const rooms = await getRoomsByLocation('location-id')",
      file: "lib/rooms.ts",
    },

    // Equipment Management Functions
    {
      name: "getAllEquipment",
      category: "Equipment Management",
      description: "Fetch all equipment items",
      status: "available",
      endpoint: "/api/equipment",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, equipment?: Equipment[], error?: string }",
      example: "const equipment = await getAllEquipment()",
      file: "lib/equipment.ts",
    },
    {
      name: "createEquipment",
      category: "Equipment Management",
      description: "Create a new equipment item",
      status: "available",
      endpoint: "/api/equipment",
      method: "POST",
      parameters: ["equipmentData: CreateEquipmentData"],
      returns: "{ success: boolean, equipment?: Equipment, error?: string }",
      example: "const result = await createEquipment({ name: 'Laser Machine', type: 'treatment' })",
      file: "lib/equipment.ts",
    },
    {
      name: "getRoomEquipment",
      category: "Equipment Management",
      description: "Get all equipment in a specific room",
      status: "available",
      endpoint: "/api/rooms/equipment",
      method: "GET",
      parameters: ["roomId: string"],
      returns: "Equipment[]",
      example: "const equipment = await getRoomEquipment('room-id')",
      file: "lib/equipment.ts",
    },
    {
      name: "assignEquipmentToRoom",
      category: "Equipment Management",
      description: "Assign equipment to a room",
      status: "available",
      endpoint: "/api/rooms/equipment/assign",
      method: "POST",
      parameters: ["roomId: string", "equipmentId: string"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await assignEquipmentToRoom('room-id', 'equipment-id')",
      file: "lib/equipment.ts",
    },

    // Analytics & Reports Functions
    {
      name: "getBookingAnalytics",
      category: "Analytics & Reports",
      description: "Get booking analytics and statistics",
      status: "available",
      endpoint: "/api/room-bookings/analytics",
      method: "GET",
      parameters: ["startDate?: string", "endDate?: string"],
      returns: "{ success: boolean, analytics?: BookingAnalytics, error?: string }",
      example: "const analytics = await getBookingAnalytics('2024-01-01', '2024-01-31')",
      file: "lib/analytics.ts",
    },
    {
      name: "getUserStats",
      category: "Analytics & Reports",
      description: "Get user statistics",
      status: "available",
      endpoint: "/api/users/stats",
      method: "GET",
      parameters: [],
      returns: "{ total: number, active: number, inactive: number, byRole: Record<string, number> }",
      example: "const stats = await getUserStats()",
      file: "lib/user.ts",
    },
    {
      name: "getLocationStats",
      category: "Analytics & Reports",
      description: "Get location-specific statistics",
      status: "available",
      endpoint: "/api/locations/stats",
      method: "GET",
      parameters: ["locationId: string"],
      returns: "LocationStats",
      example: "const stats = await getLocationStats('location-id')",
      file: "lib/analytics.ts",
    },
    {
      name: "getTreatmentStats",
      category: "Analytics & Reports",
      description: "Get treatment popularity and revenue statistics",
      status: "available",
      endpoint: "/api/treatments/stats",
      method: "GET",
      parameters: ["startDate?: string", "endDate?: string"],
      returns: "TreatmentStats",
      example: "const stats = await getTreatmentStats('2024-01-01', '2024-01-31')",
      file: "lib/analytics.ts",
    },

    // System Health Functions
    {
      name: "getSystemHealth",
      category: "System Health",
      description: "Check overall system health",
      status: "available",
      endpoint: "/api/system/health",
      method: "GET",
      parameters: [],
      returns: "{ status: string, checks: HealthCheck[], timestamp: string }",
      example: "const health = await getSystemHealth()",
      file: "lib/system.ts",
    },
    {
      name: "checkDatabaseConnection",
      category: "System Health",
      description: "Test database connectivity",
      status: "available",
      endpoint: "/api/system/database",
      method: "GET",
      parameters: [],
      returns: "{ connected: boolean, latency?: number, error?: string }",
      example: "const dbStatus = await checkDatabaseConnection()",
      file: "lib/system.ts",
    },
    {
      name: "getEnvironmentInfo",
      category: "System Health",
      description: "Get environment configuration status",
      status: "available",
      endpoint: "/api/system/environment",
      method: "GET",
      parameters: [],
      returns: "{ environment: string, variables: EnvCheck[], timestamp: string }",
      example: "const envInfo = await getEnvironmentInfo()",
      file: "lib/system.ts",
    },
    {
      name: "getSecurityStatus",
      category: "System Health",
      description: "Check security configuration",
      status: "available",
      endpoint: "/api/system/security",
      method: "GET",
      parameters: [],
      returns: "{ secure: boolean, checks: SecurityCheck[], recommendations?: string[] }",
      example: "const security = await getSecurityStatus()",
      file: "lib/system.ts",
    },

    // Package Management Functions
    {
      name: "getAllPackages",
      category: "Package Management",
      description: "Fetch all treatment packages",
      status: "available",
      endpoint: "/api/packages",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, packages?: Package[], error?: string }",
      example: "const packages = await getAllPackages()",
      file: "lib/packages.ts",
    },
    {
      name: "createPackage",
      category: "Package Management",
      description: "Create a new treatment package",
      status: "available",
      endpoint: "/api/packages",
      method: "POST",
      parameters: ["packageData: CreatePackageData"],
      returns: "{ success: boolean, package?: Package, error?: string }",
      example: "const result = await createPackage({ name: 'Spa Day Package', treatments: ['facial', 'massage'] })",
      file: "lib/packages.ts",
    },
    {
      name: "getClientPackages",
      category: "Package Management",
      description: "Get packages purchased by a client",
      status: "available",
      endpoint: "/api/clients/packages",
      method: "GET",
      parameters: ["clientId: string"],
      returns: "ClientPackage[]",
      example: "const packages = await getClientPackages('client-id')",
      file: "lib/packages.ts",
    },

    // Product Management Functions
    {
      name: "getAllProducts",
      category: "Product Management",
      description: "Fetch all products",
      status: "available",
      endpoint: "/api/products",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, products?: Product[], error?: string }",
      example: "const products = await getAllProducts()",
      file: "lib/products.ts",
    },
    {
      name: "createProduct",
      category: "Product Management",
      description: "Create a new product",
      status: "available",
      endpoint: "/api/products",
      method: "POST",
      parameters: ["productData: CreateProductData"],
      returns: "{ success: boolean, product?: Product, error?: string }",
      example: "const result = await createProduct({ name: 'Face Cream', price: 45.99 })",
      file: "lib/products.ts",
    },
    {
      name: "getInventoryStatus",
      category: "Product Management",
      description: "Get current inventory levels",
      status: "available",
      endpoint: "/api/products/inventory",
      method: "GET",
      parameters: [],
      returns: "{ success: boolean, inventory?: InventoryItem[], error?: string }",
      example: "const inventory = await getInventoryStatus()",
      file: "lib/products.ts",
    },
    {
      name: "updateInventory",
      category: "Product Management",
      description: "Update product inventory levels",
      status: "available",
      endpoint: "/api/products/inventory",
      method: "PUT",
      parameters: ["productId: string", "adjustment: InventoryAdjustment"],
      returns: "{ success: boolean, error?: string }",
      example: "const result = await updateInventory('product-id', { quantity: 10, type: 'restock' })",
      file: "lib/products.ts",
    },
  ]

  const categories = [
    { id: "all", name: "All Functions", icon: Code },
    { id: "User Management", name: "User Management", icon: Users },
    { id: "Location Management", name: "Location Management", icon: MapPin },
    { id: "Client Management", name: "Client Management", icon: UserCheck },
    { id: "Treatment Management", name: "Treatment Management", icon: Package },
    { id: "Booking System", name: "Booking System", icon: Calendar },
    { id: "Room Management", name: "Room Management", icon: Building },
    { id: "Equipment Management", name: "Equipment Management", icon: Wrench },
    { id: "Analytics & Reports", name: "Analytics & Reports", icon: BarChart3 },
    { id: "System Health", name: "System Health", icon: Activity },
    { id: "Package Management", name: "Package Management", icon: Package },
    { id: "Product Management", name: "Product Management", icon: Database },
  ]

  const filteredFunctions = useMemo(() => {
    return systemFunctions.filter((func) => {
      const matchesSearch =
        func.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        func.description.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === "all" || func.category === selectedCategory
      const matchesStatus = selectedStatus === "all" || func.status === selectedStatus

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [searchTerm, selectedCategory, selectedStatus, systemFunctions])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "partial":
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case "missing":
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-100 text-green-800">Available</Badge>
      case "partial":
        return <Badge className="bg-yellow-100 text-yellow-800">Partial</Badge>
      case "missing":
        return <Badge className="bg-red-100 text-red-800">Missing</Badge>
      default:
        return null
    }
  }

  const testFunction = async (func: SystemFunction) => {
    if (!func.endpoint) {
      toast.error("No endpoint available for testing")
      return
    }

    try {
      toast.info(`Testing ${func.name}...`)
      const response = await fetch(func.endpoint)
      const data = await response.json()

      if (response.ok) {
        toast.success(`${func.name} test successful`)
      } else {
        toast.error(`${func.name} test failed: ${data.error || "Unknown error"}`)
      }
    } catch (error) {
      toast.error(`${func.name} test failed: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  const functionStats = useMemo(() => {
    const total = systemFunctions.length
    const available = systemFunctions.filter((f) => f.status === "available").length
    const partial = systemFunctions.filter((f) => f.status === "partial").length
    const missing = systemFunctions.filter((f) => f.status === "missing").length

    return { total, available, partial, missing }
  }, [systemFunctions])

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Function Explorer</h1>
          <p className="text-muted-foreground">Browse and test all system functions</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm">
            <Badge variant="outline" className="mr-2 bg-green-50 text-green-700">
              {functionStats.available} Available
            </Badge>
            <Badge variant="outline" className="mr-2 bg-yellow-50 text-yellow-700">
              {functionStats.partial} Partial
            </Badge>
            <Badge variant="outline" className="mr-2 bg-red-50 text-red-700">
              {functionStats.missing} Missing
            </Badge>
            <Badge variant="secondary">{functionStats.total} Total</Badge>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search functions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border rounded-md text-sm"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 border rounded-md text-sm"
              >
                <option value="all">All Status</option>
                <option value="available">Available</option>
                <option value="partial">Partial</option>
                <option value="missing">Missing</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Functions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFunctions.map((func, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base font-semibold">{func.name}</CardTitle>
                  <CardDescription className="text-sm mt-1">{func.category}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusIcon(func.status)}
                  {getStatusBadge(func.status)}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-sm text-gray-600 mb-4">{func.description}</p>

              <div className="space-y-2 text-xs text-gray-500">
                {func.endpoint && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {func.method}
                    </Badge>
                    <code className="bg-gray-100 px-1 py-0.5 rounded text-xs">{func.endpoint}</code>
                  </div>
                )}
                {func.file && (
                  <div className="flex items-center gap-1">
                    <Code className="h-3 w-3" />
                    <span>{func.file}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                      <Eye className="h-3 w-3 mr-1" />
                      Details
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        {func.name}
                        {getStatusBadge(func.status)}
                      </DialogTitle>
                      <DialogDescription>{func.description}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      {func.endpoint && (
                        <div>
                          <h4 className="font-medium mb-2">API Endpoint</h4>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{func.method}</Badge>
                            <code className="bg-gray-100 px-2 py-1 rounded text-sm">{func.endpoint}</code>
                          </div>
                        </div>
                      )}

                      {func.parameters && func.parameters.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Parameters</h4>
                          <ul className="space-y-1">
                            {func.parameters.map((param, i) => (
                              <li key={i} className="text-sm">
                                <code className="bg-gray-100 px-1 py-0.5 rounded">{param}</code>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {func.returns && (
                        <div>
                          <h4 className="font-medium mb-2">Returns</h4>
                          <code className="bg-gray-100 px-2 py-1 rounded text-sm block">{func.returns}</code>
                        </div>
                      )}

                      {func.example && (
                        <div>
                          <h4 className="font-medium mb-2">Example Usage</h4>
                          <code className="bg-gray-100 px-2 py-1 rounded text-sm block">{func.example}</code>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>

                {func.status === "available" && func.endpoint && (
                  <Button variant="default" size="sm" onClick={() => testFunction(func)} className="flex-1">
                    <Play className="h-3 w-3 mr-1" />
                    Test
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredFunctions.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No functions found matching your criteria.</p>
            <p className="text-sm text-gray-400 mt-2">Try adjusting your search terms or filters.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
