"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Search,
  Eye,
  Play,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Code,
  Users,
  MapPin,
  Calendar,
  Package,
  Building,
  Wrench,
  BarChart3,
  Activity,
  UserCheck,
  Settings,
} from "lucide-react"

interface SystemFunction {
  id: string
  name: string
  category: string
  description: string
  status: "available" | "partial" | "missing"
  parameters?: string[]
  returns?: string
  example?: string
  endpoint?: string
  method?: string
}

const systemFunctions: SystemFunction[] = [
  // User Management Functions
  {
    id: "user-001",
    name: "createUser",
    category: "User Management",
    description: "Create a new user account with role and location assignments",
    status: "available",
    parameters: ["email", "first_name", "last_name", "role", "location_ids?"],
    returns: "UserProfile",
    endpoint: "/api/users",
    method: "POST",
    example: `await createUser({
  email: "user@spa.com",
  first_name: "John",
  last_name: "Doe",
  role: "therapist"
})`,
  },
  {
    id: "user-002",
    name: "getAllUsers",
    category: "User Management",
    description: "Fetch all users including deactivated ones for admin purposes",
    status: "available",
    parameters: [],
    returns: "UserProfile[]",
    endpoint: "/api/users",
    method: "GET",
    example: `const { users } = await getAllUsers()`,
  },
  {
    id: "user-003",
    name: "updateUser",
    category: "User Management",
    description: "Update user profile and location assignments",
    status: "available",
    parameters: ["userId", "updates"],
    returns: "UserProfile",
    endpoint: "/api/users",
    method: "PUT",
    example: `await updateUser(userId, {
  role: "manager",
  location_ids: ["loc-1", "loc-2"]
})`,
  },
  {
    id: "user-004",
    name: "deactivateUser",
    category: "User Management",
    description: "Soft delete user account while preserving historical data",
    status: "available",
    parameters: ["userId", "deactivatedBy"],
    returns: "boolean",
    example: `await deactivateUser(userId, currentUserId)`,
  },
  {
    id: "user-005",
    name: "reactivateUser",
    category: "User Management",
    description: "Reactivate a previously deactivated user account",
    status: "available",
    parameters: ["userId", "reactivatedBy"],
    returns: "boolean",
    example: `await reactivateUser(userId, currentUserId)`,
  },
  {
    id: "user-006",
    name: "assignUserToLocation",
    category: "User Management",
    description: "Assign user to a specific spa location",
    status: "available",
    parameters: ["userId", "locationId", "assignerId?"],
    returns: "boolean",
    example: `await assignUserToLocation(userId, locationId)`,
  },
  {
    id: "user-007",
    name: "getUserEffectiveLocations",
    category: "User Management",
    description: "Get all locations a user has access to",
    status: "available",
    parameters: ["userId"],
    returns: "EffectiveLocation[]",
    example: `const { locations } = await getUserEffectiveLocations(userId)`,
  },

  // Location Management Functions
  {
    id: "location-001",
    name: "createLocation",
    category: "Location Management",
    description: "Create a new spa location with address and contact details",
    status: "available",
    parameters: ["name", "address", "city", "state", "phone", "email"],
    returns: "Location",
    endpoint: "/api/locations",
    method: "POST",
    example: `await createLocation({
  name: "Downtown Spa",
  address: "123 Main St",
  city: "New York",
  state: "NY"
})`,
  },
  {
    id: "location-002",
    name: "getAllLocations",
    category: "Location Management",
    description: "Fetch all active spa locations",
    status: "available",
    parameters: [],
    returns: "Location[]",
    endpoint: "/api/locations",
    method: "GET",
    example: `const { locations } = await getAllLocations()`,
  },
  {
    id: "location-003",
    name: "updateLocation",
    category: "Location Management",
    description: "Update location details and settings",
    status: "available",
    parameters: ["locationId", "updates"],
    returns: "Location",
    endpoint: "/api/locations",
    method: "PUT",
    example: `await updateLocation(locationId, {
  phone: "555-0123",
  email: "contact@spa.com"
})`,
  },
  {
    id: "location-004",
    name: "getUsersByLocation",
    category: "Location Management",
    description: "Get all staff members assigned to a location",
    status: "available",
    parameters: ["locationId", "includeFormer?"],
    returns: "UserProfile[]",
    example: `const users = await getUsersByLocation(locationId, true)`,
  },

  // Client Management Functions
  {
    id: "client-001",
    name: "createClient",
    category: "Client Management",
    description: "Register a new client with contact information",
    status: "available",
    parameters: ["first_name", "last_name", "email", "phone", "location_id"],
    returns: "ClientProfile",
    endpoint: "/api/clients",
    method: "POST",
    example: `await createClient({
  first_name: "Jane",
  last_name: "Smith",
  email: "jane@email.com",
  phone: "555-0124"
})`,
  },
  {
    id: "client-002",
    name: "getAllClients",
    category: "Client Management",
    description: "Fetch all client profiles with filtering options",
    status: "available",
    parameters: ["filters?"],
    returns: "ClientProfile[]",
    endpoint: "/api/clients",
    method: "GET",
    example: `const { clients } = await getAllClients()`,
  },
  {
    id: "client-003",
    name: "updateClient",
    category: "Client Management",
    description: "Update client profile and preferences",
    status: "available",
    parameters: ["clientId", "updates"],
    returns: "ClientProfile",
    endpoint: "/api/clients",
    method: "PUT",
    example: `await updateClient(clientId, {
  phone: "555-9999",
  membership_level: "premium"
})`,
  },
  {
    id: "client-004",
    name: "searchClients",
    category: "Client Management",
    description: "Search clients by name, email, or phone",
    status: "available",
    parameters: ["query"],
    returns: "ClientProfile[]",
    example: `const clients = await searchClients("jane smith")`,
  },

  // Treatment Management Functions
  {
    id: "treatment-001",
    name: "createTreatment",
    category: "Treatment Management",
    description: "Create a new treatment service with pricing",
    status: "available",
    parameters: ["name", "description", "duration", "base_price", "category_id"],
    returns: "Treatment",
    endpoint: "/api/treatments",
    method: "POST",
    example: `await createTreatment({
  name: "Relaxing Facial",
  duration: 60,
  base_price: 85.00
})`,
  },
  {
    id: "treatment-002",
    name: "getAllTreatments",
    category: "Treatment Management",
    description: "Fetch all available treatments with categories",
    status: "available",
    parameters: ["location_id?"],
    returns: "Treatment[]",
    endpoint: "/api/treatments",
    method: "GET",
    example: `const { treatments } = await getAllTreatments()`,
  },
  {
    id: "treatment-003",
    name: "getTreatmentCategories",
    category: "Treatment Management",
    description: "Get all treatment categories for organization",
    status: "available",
    parameters: [],
    returns: "TreatmentCategory[]",
    endpoint: "/api/treatment-categories",
    method: "GET",
    example: `const { categories } = await getTreatmentCategories()`,
  },
  {
    id: "treatment-004",
    name: "updateTreatment",
    category: "Treatment Management",
    description: "Update treatment details and pricing",
    status: "available",
    parameters: ["treatmentId", "updates"],
    returns: "Treatment",
    endpoint: "/api/treatments",
    method: "PUT",
    example: `await updateTreatment(treatmentId, {
  base_price: 95.00,
  duration: 75
})`,
  },

  // Booking System Functions
  {
    id: "booking-001",
    name: "createAppointment",
    category: "Booking System",
    description: "Create a new client appointment with treatment and room",
    status: "available",
    parameters: ["client_id", "treatment_id", "room_id", "start_time", "end_time"],
    returns: "Appointment",
    endpoint: "/api/appointments",
    method: "POST",
    example: `await createAppointment({
  client_id: "client-123",
  treatment_id: "treatment-456",
  start_time: "2024-01-15T10:00:00Z"
})`,
  },
  {
    id: "booking-002",
    name: "getAllAppointments",
    category: "Booking System",
    description: "Fetch appointments with filtering by date and location",
    status: "available",
    parameters: ["filters?"],
    returns: "Appointment[]",
    endpoint: "/api/appointments",
    method: "GET",
    example: `const { appointments } = await getAllAppointments({
  date: "2024-01-15",
  location_id: "loc-1"
})`,
  },
  {
    id: "booking-003",
    name: "checkRoomAvailability",
    category: "Booking System",
    description: "Check if rooms are available for booking",
    status: "available",
    parameters: ["start_time", "end_time", "location_id?"],
    returns: "AvailabilityResult",
    endpoint: "/api/room-bookings/availability",
    method: "GET",
    example: `const availability = await checkRoomAvailability(
  "2024-01-15T10:00:00Z",
  "2024-01-15T11:00:00Z"
)`,
  },
  {
    id: "booking-004",
    name: "createRoomBooking",
    category: "Booking System",
    description: "Book a room for maintenance or blocking",
    status: "available",
    parameters: ["room_id", "start_time", "end_time", "booking_type", "title"],
    returns: "RoomBooking",
    endpoint: "/api/room-bookings",
    method: "POST",
    example: `await createRoomBooking({
  room_id: "room-1",
  booking_type: "maintenance",
  title: "Deep Cleaning"
})`,
  },

  // Room Management Functions
  {
    id: "room-001",
    name: "createRoom",
    category: "Room Management",
    description: "Create a new treatment room with equipment",
    status: "available",
    parameters: ["name", "room_type_id", "location_id", "capacity"],
    returns: "Room",
    endpoint: "/api/rooms",
    method: "POST",
    example: `await createRoom({
  name: "Facial Room 1",
  room_type_id: "type-facial",
  location_id: "loc-1"
})`,
  },
  {
    id: "room-002",
    name: "getAllRooms",
    category: "Room Management",
    description: "Fetch all rooms with equipment and availability",
    status: "available",
    parameters: ["location_id?"],
    returns: "Room[]",
    endpoint: "/api/rooms",
    method: "GET",
    example: `const { rooms } = await getAllRooms(locationId)`,
  },
  {
    id: "room-003",
    name: "getRoomTypes",
    category: "Room Management",
    description: "Get all available room types and configurations",
    status: "available",
    parameters: [],
    returns: "RoomType[]",
    endpoint: "/api/room-types",
    method: "GET",
    example: `const { roomTypes } = await getRoomTypes()`,
  },
  {
    id: "room-004",
    name: "assignEquipmentToRoom",
    category: "Room Management",
    description: "Assign equipment items to a specific room",
    status: "available",
    parameters: ["room_id", "equipment_id", "quantity"],
    returns: "boolean",
    endpoint: "/api/rooms/[roomId]/equipment",
    method: "POST",
    example: `await assignEquipmentToRoom(roomId, equipmentId, 2)`,
  },

  // Equipment Management Functions
  {
    id: "equipment-001",
    name: "createEquipment",
    category: "Equipment Management",
    description: "Add new equipment item to inventory",
    status: "available",
    parameters: ["name", "type", "model", "serial_number", "location_id"],
    returns: "Equipment",
    endpoint: "/api/equipment",
    method: "POST",
    example: `await createEquipment({
  name: "Facial Steamer",
  type: "steamer",
  model: "Pro-Steam 3000"
})`,
  },
  {
    id: "equipment-002",
    name: "getAllEquipment",
    category: "Equipment Management",
    description: "Fetch all equipment with status and location",
    status: "available",
    parameters: ["location_id?"],
    returns: "Equipment[]",
    endpoint: "/api/equipment",
    method: "GET",
    example: `const { equipment } = await getAllEquipment()`,
  },
  {
    id: "equipment-003",
    name: "updateEquipmentStatus",
    category: "Equipment Management",
    description: "Update equipment maintenance status",
    status: "partial",
    parameters: ["equipment_id", "status", "notes?"],
    returns: "Equipment",
    example: `await updateEquipmentStatus(equipmentId, "maintenance", "Needs repair")`,
  },

  // Analytics & Reports Functions
  {
    id: "analytics-001",
    name: "getBookingAnalytics",
    category: "Analytics & Reports",
    description: "Get comprehensive booking statistics and trends",
    status: "available",
    parameters: ["date_range", "location_id?"],
    returns: "BookingAnalytics",
    endpoint: "/api/room-bookings/analytics",
    method: "GET",
    example: `const analytics = await getBookingAnalytics({
  start_date: "2024-01-01",
  end_date: "2024-01-31"
})`,
  },
  {
    id: "analytics-002",
    name: "getRevenueReport",
    category: "Analytics & Reports",
    description: "Generate revenue reports by treatment and location",
    status: "partial",
    parameters: ["date_range", "group_by"],
    returns: "RevenueReport",
    example: `const report = await getRevenueReport({
  start_date: "2024-01-01",
  group_by: "treatment"
})`,
  },
  {
    id: "analytics-003",
    name: "getClientAnalytics",
    category: "Analytics & Reports",
    description: "Analyze client behavior and retention metrics",
    status: "missing",
    parameters: ["date_range", "location_id?"],
    returns: "ClientAnalytics",
    example: `const clientStats = await getClientAnalytics(dateRange)`,
  },

  // System Health Functions
  {
    id: "system-001",
    name: "checkSystemHealth",
    category: "System Health",
    description: "Comprehensive system health and connectivity check",
    status: "available",
    parameters: [],
    returns: "HealthStatus",
    endpoint: "/api/system/health",
    method: "GET",
    example: `const health = await checkSystemHealth()`,
  },
  {
    id: "system-002",
    name: "validateEnvironment",
    category: "System Health",
    description: "Validate environment configuration and security",
    status: "available",
    parameters: [],
    returns: "EnvironmentStatus",
    endpoint: "/api/system/environment",
    method: "GET",
    example: `const envStatus = await validateEnvironment()`,
  },
  {
    id: "system-003",
    name: "checkSecurityConfig",
    category: "System Health",
    description: "Validate security settings and permissions",
    status: "available",
    parameters: [],
    returns: "SecurityStatus",
    endpoint: "/api/system/security",
    method: "GET",
    example: `const security = await checkSecurityConfig()`,
  },
  {
    id: "system-004",
    name: "runSystemTests",
    category: "System Health",
    description: "Execute comprehensive system test suite",
    status: "available",
    parameters: ["test_suite?"],
    returns: "TestResults",
    endpoint: "/api/system/test-runner",
    method: "POST",
    example: `const results = await runSystemTests("full")`,
  },
]

const categories = [
  { name: "All", icon: Settings, count: systemFunctions.length },
  {
    name: "User Management",
    icon: Users,
    count: systemFunctions.filter((f) => f.category === "User Management").length,
  },
  {
    name: "Location Management",
    icon: MapPin,
    count: systemFunctions.filter((f) => f.category === "Location Management").length,
  },
  {
    name: "Client Management",
    icon: UserCheck,
    count: systemFunctions.filter((f) => f.category === "Client Management").length,
  },
  {
    name: "Treatment Management",
    icon: Package,
    count: systemFunctions.filter((f) => f.category === "Treatment Management").length,
  },
  {
    name: "Booking System",
    icon: Calendar,
    count: systemFunctions.filter((f) => f.category === "Booking System").length,
  },
  {
    name: "Room Management",
    icon: Building,
    count: systemFunctions.filter((f) => f.category === "Room Management").length,
  },
  {
    name: "Equipment Management",
    icon: Wrench,
    count: systemFunctions.filter((f) => f.category === "Equipment Management").length,
  },
  {
    name: "Analytics & Reports",
    icon: BarChart3,
    count: systemFunctions.filter((f) => f.category === "Analytics & Reports").length,
  },
  {
    name: "System Health",
    icon: Activity,
    count: systemFunctions.filter((f) => f.category === "System Health").length,
  },
]

export default function FunctionExplorerPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedFunction, setSelectedFunction] = useState<SystemFunction | null>(null)

  const filteredFunctions = useMemo(() => {
    return systemFunctions.filter((func) => {
      const matchesSearch =
        func.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        func.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === "All" || func.category === selectedCategory
      const matchesStatus = statusFilter === "all" || func.status === statusFilter

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [searchQuery, selectedCategory, statusFilter])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800 border-green-200"
      case "partial":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "missing":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available":
        return <CheckCircle className="h-4 w-4" />
      case "partial":
        return <AlertTriangle className="h-4 w-4" />
      case "missing":
        return <XCircle className="h-4 w-4" />
      default:
        return null
    }
  }

  const testFunction = async (func: SystemFunction) => {
    if (func.endpoint && func.method) {
      try {
        const response = await fetch(func.endpoint, {
          method: func.method,
        })
        const data = await response.json()
        console.log(`Test result for ${func.name}:`, data)
        alert(`Test completed! Check console for details.`)
      } catch (error) {
        console.error(`Test failed for ${func.name}:`, error)
        alert(`Test failed: ${error}`)
      }
    } else {
      alert(`Function ${func.name} is not directly testable via API`)
    }
  }

  const statusCounts = {
    available: systemFunctions.filter((f) => f.status === "available").length,
    partial: systemFunctions.filter((f) => f.status === "partial").length,
    missing: systemFunctions.filter((f) => f.status === "missing").length,
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Function Explorer</h1>
          <p className="text-muted-foreground">Browse and test all system functions</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-green-50">
            {statusCounts.available} Available
          </Badge>
          <Badge variant="outline" className="bg-yellow-50">
            {statusCounts.partial} Partial
          </Badge>
          <Badge variant="outline" className="bg-red-50">
            {statusCounts.missing} Missing
          </Badge>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search functions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.name} value={category.name}>
                    <div className="flex items-center gap-2">
                      <category.icon className="h-4 w-4" />
                      {category.name} ({category.count})
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="missing">Missing</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="text-sm text-muted-foreground mb-4">
        Showing {filteredFunctions.length} of {systemFunctions.length} functions
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFunctions.map((func) => (
          <Card key={func.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base font-mono">{func.name}</CardTitle>
                  <CardDescription className="text-xs mt-1">{func.category}</CardDescription>
                </div>
                <Badge className={`text-xs ${getStatusColor(func.status)}`}>
                  <div className="flex items-center gap-1">
                    {getStatusIcon(func.status)}
                    {func.status}
                  </div>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">{func.description}</p>

              {func.parameters && func.parameters.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-500 mb-1">Parameters:</p>
                  <div className="flex flex-wrap gap-1">
                    {func.parameters.slice(0, 3).map((param) => (
                      <Badge key={param} variant="outline" className="text-xs">
                        {param}
                      </Badge>
                    ))}
                    {func.parameters.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{func.parameters.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-mono">{func.name}</DialogTitle>
                      <DialogDescription>{func.description}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Status</h4>
                        <Badge className={getStatusColor(func.status)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(func.status)}
                            {func.status}
                          </div>
                        </Badge>
                      </div>

                      {func.parameters && (
                        <div>
                          <h4 className="font-medium mb-2">Parameters</h4>
                          <div className="flex flex-wrap gap-1">
                            {func.parameters.map((param) => (
                              <Badge key={param} variant="outline">
                                {param}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {func.returns && (
                        <div>
                          <h4 className="font-medium mb-2">Returns</h4>
                          <Badge variant="secondary">{func.returns}</Badge>
                        </div>
                      )}

                      {func.endpoint && (
                        <div>
                          <h4 className="font-medium mb-2">API Endpoint</h4>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{func.method}</Badge>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">{func.endpoint}</code>
                          </div>
                        </div>
                      )}

                      {func.example && (
                        <div>
                          <h4 className="font-medium mb-2">Example Usage</h4>
                          <pre className="text-xs bg-gray-50 p-3 rounded overflow-auto">{func.example}</pre>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>

                {func.status === "available" && func.endpoint && (
                  <Button size="sm" onClick={() => testFunction(func)} className="bg-blue-600 hover:bg-blue-700">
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
            <Code className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No functions found matching your criteria</p>
            <p className="text-sm text-gray-400 mt-2">Try adjusting your search or filters</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
