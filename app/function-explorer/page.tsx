"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  Users,
  MapPin,
  Calendar,
  Package,
  Settings,
  Activity,
  Building,
  UserCheck,
  Wrench,
  BarChart3,
  Search,
  ExternalLink,
  Code,
  Play,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"

interface FunctionCategory {
  name: string
  icon: any
  description: string
  functions: SystemFunction[]
}

interface SystemFunction {
  name: string
  description: string
  endpoint?: string
  method?: string
  component?: string
  page?: string
  status: "available" | "partial" | "missing"
  category: string
  parameters?: string[]
  returns?: string
  example?: string
}

export default function FunctionExplorerPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedFunction, setSelectedFunction] = useState<SystemFunction | null>(null)
  const [showFunctionDialog, setShowFunctionDialog] = useState(false)

  const functionCategories: FunctionCategory[] = [
    {
      name: "User Management",
      icon: Users,
      description: "User authentication, profiles, and role management",
      functions: [
        {
          name: "Get All Users",
          description: "Retrieve all system users with their profiles and locations",
          endpoint: "/api/users",
          method: "GET",
          status: "available",
          category: "User Management",
          returns: "Array of user objects with profile data",
          example: "fetch('/api/users')",
        },
        {
          name: "Create User",
          description: "Create a new user account with role assignment",
          endpoint: "/api/users",
          method: "POST",
          status: "available",
          category: "User Management",
          parameters: ["email", "first_name", "last_name", "role"],
          returns: "Created user object",
          example: "POST /api/users with user data",
        },
        {
          name: "User Profiles Management",
          description: "Manage detailed user profiles and settings",
          endpoint: "/api/users/profiles",
          method: "GET",
          status: "available",
          category: "User Management",
          returns: "User profiles with extended information",
        },
        {
          name: "User Reactivation",
          description: "Reactivate deactivated user accounts",
          endpoint: "/api/users/reactivate",
          method: "POST",
          status: "available",
          category: "User Management",
          parameters: ["userId", "locationIds"],
        },
        {
          name: "Comprehensive Staff Dialog",
          description: "Advanced staff management interface",
          component: "ComprehensiveStaffDialog",
          page: "/users",
          status: "available",
          category: "User Management",
        },
        {
          name: "User System Tester",
          description: "Test user management functions",
          component: "UserSystemTester",
          status: "available",
          category: "User Management",
        },
      ],
    },
    {
      name: "Location Management",
      icon: MapPin,
      description: "Spa location management and configuration",
      functions: [
        {
          name: "Get All Locations",
          description: "Retrieve all spa locations with details",
          endpoint: "/api/locations",
          method: "GET",
          status: "available",
          category: "Location Management",
          returns: "Array of location objects",
          example: "fetch('/api/locations')",
        },
        {
          name: "Create Location",
          description: "Add a new spa location",
          endpoint: "/api/locations",
          method: "POST",
          status: "available",
          category: "Location Management",
          parameters: ["name", "address", "city", "state", "phone", "email"],
          returns: "Created location object",
        },
        {
          name: "Update Location",
          description: "Update existing location information",
          endpoint: "/api/locations",
          method: "PUT",
          status: "available",
          category: "Location Management",
          parameters: ["id", "location data"],
        },
        {
          name: "Location Management Dialog",
          description: "Comprehensive location management interface",
          component: "LocationManagementDialog",
          status: "available",
          category: "Location Management",
        },
        {
          name: "Location Staff Dialog",
          description: "Manage staff assignments per location",
          component: "LocationStaffDialog",
          status: "available",
          category: "Location Management",
        },
        {
          name: "Location System Tester",
          description: "Test location management functions",
          component: "LocationSystemTester",
          status: "available",
          category: "Location Management",
        },
        {
          name: "Admin Locations Page",
          description: "Full location administration interface",
          page: "/admin/locations",
          status: "available",
          category: "Location Management",
        },
      ],
    },
    {
      name: "Client Management",
      icon: UserCheck,
      description: "Client profiles, packages, and relationship management",
      functions: [
        {
          name: "Get All Clients",
          description: "Retrieve all client profiles",
          endpoint: "/api/clients",
          method: "GET",
          status: "available",
          category: "Client Management",
          returns: "Array of client profiles",
          example: "fetch('/api/clients')",
        },
        {
          name: "Create Client",
          description: "Register a new client",
          endpoint: "/api/clients",
          method: "POST",
          status: "available",
          category: "Client Management",
          parameters: ["first_name", "last_name", "email", "phone"],
          returns: "Created client profile",
        },
        {
          name: "Update Client",
          description: "Update client information",
          endpoint: "/api/clients",
          method: "PUT",
          status: "available",
          category: "Client Management",
          parameters: ["id", "client data"],
        },
        {
          name: "Enhanced Client Form",
          description: "Comprehensive client registration form",
          component: "EnhancedClientForm",
          status: "available",
          category: "Client Management",
        },
        {
          name: "Client Package Dashboard",
          description: "Manage client packages and sessions",
          component: "ClientPackageDashboard",
          status: "available",
          category: "Client Management",
        },
        {
          name: "Staff Client Lookup",
          description: "Quick client search for staff",
          component: "StaffClientLookup",
          status: "available",
          category: "Client Management",
        },
        {
          name: "Clients Page",
          description: "Main client management interface",
          page: "/clients",
          status: "available",
          category: "Client Management",
        },
        {
          name: "Client Login",
          description: "Client self-service login portal",
          page: "/client-login",
          status: "available",
          category: "Client Management",
        },
        {
          name: "My Account Page",
          description: "Client account management interface",
          page: "/my-account",
          status: "available",
          category: "Client Management",
        },
      ],
    },
    {
      name: "Treatment Management",
      icon: Package,
      description: "Treatment catalog, pricing, and service management",
      functions: [
        {
          name: "Get All Treatments",
          description: "Retrieve all available treatments",
          endpoint: "/api/treatments",
          method: "GET",
          status: "available",
          category: "Treatment Management",
          returns: "Array of treatment objects with pricing and duration",
          example: "fetch('/api/treatments')",
        },
        {
          name: "Create Treatment",
          description: "Add a new treatment to the catalog",
          endpoint: "/api/treatments",
          method: "POST",
          status: "available",
          category: "Treatment Management",
          parameters: ["name", "description", "duration", "base_price", "category"],
          returns: "Created treatment object",
        },
        {
          name: "Update Treatment",
          description: "Modify existing treatment details",
          endpoint: "/api/treatments",
          method: "PUT",
          status: "available",
          category: "Treatment Management",
          parameters: ["id", "treatment data"],
        },
        {
          name: "Treatment Categories",
          description: "Manage treatment categories and organization",
          endpoint: "/api/treatment-categories",
          method: "GET",
          status: "available",
          category: "Treatment Management",
          returns: "Array of treatment categories",
        },
        {
          name: "Enhanced Treatments API",
          description: "Advanced treatment management with location settings",
          endpoint: "/api/treatments/enhanced",
          method: "GET",
          status: "available",
          category: "Treatment Management",
        },
        {
          name: "Treatment Equipment Requirements",
          description: "Manage equipment needed for treatments",
          component: "TreatmentEquipmentRequirements",
          status: "available",
          category: "Treatment Management",
        },
        {
          name: "Treatment Addon Manager",
          description: "Manage treatment add-ons and enhancements",
          component: "TreatmentAddonManager",
          status: "available",
          category: "Treatment Management",
        },
        {
          name: "Treatments Table",
          description: "Tabular view of all treatments",
          component: "TreatmentsTable",
          status: "available",
          category: "Treatment Management",
        },
        {
          name: "Treatment System Tester",
          description: "Test treatment management functions",
          component: "TreatmentSystemTester",
          status: "available",
          category: "Treatment Management",
        },
        {
          name: "Treatments Page",
          description: "Main treatment management interface",
          page: "/treatments",
          status: "available",
          category: "Treatment Management",
        },
      ],
    },
    {
      name: "Booking & Appointments",
      icon: Calendar,
      description: "Appointment scheduling and booking management",
      functions: [
        {
          name: "Get Appointments",
          description: "Retrieve all appointments with client and treatment details",
          endpoint: "/api/appointments",
          method: "GET",
          status: "available",
          category: "Booking & Appointments",
          returns: "Array of appointment objects",
          example: "fetch('/api/appointments')",
        },
        {
          name: "Create Appointment",
          description: "Schedule a new appointment",
          endpoint: "/api/appointments",
          method: "POST",
          status: "available",
          category: "Booking & Appointments",
          parameters: ["client_id", "treatment_id", "location_id", "appointment_date", "appointment_time"],
          returns: "Created appointment object",
        },
        {
          name: "Integrated Appointments",
          description: "Advanced appointment creation with room booking",
          endpoint: "/api/appointments/integrated",
          method: "POST",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Room Bookings",
          description: "Manage room reservations and availability",
          endpoint: "/api/room-bookings",
          method: "GET",
          status: "available",
          category: "Booking & Appointments",
          returns: "Array of room booking objects",
        },
        {
          name: "Create Room Booking",
          description: "Reserve a room for appointments or maintenance",
          endpoint: "/api/room-bookings",
          method: "POST",
          status: "available",
          category: "Booking & Appointments",
          parameters: ["room_id", "client_id", "title", "start_time", "end_time", "booking_type"],
        },
        {
          name: "Check Room Availability",
          description: "Verify room availability for booking",
          endpoint: "/api/room-bookings/availability",
          method: "GET",
          status: "available",
          category: "Booking & Appointments",
          parameters: ["room_id", "start_time", "end_time"],
        },
        {
          name: "Simple Booking Form",
          description: "Basic appointment booking interface",
          component: "SimpleBookingForm",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Enhanced Booking Form",
          description: "Advanced multi-step booking process",
          component: "EnhancedBookingForm",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Integrated Treatment Booking",
          description: "Complete booking system with room and equipment",
          component: "IntegratedTreatmentBooking",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Appointment Booking with Packages",
          description: "Book appointments using client packages",
          component: "AppointmentBookingWithPackages",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Appointments Page",
          description: "Main appointments management interface",
          page: "/appointments",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Enhanced Booking Page",
          description: "Advanced booking interface",
          page: "/enhanced-booking",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Integrated Booking Page",
          description: "Complete integrated booking system",
          page: "/integrated-booking",
          status: "available",
          category: "Booking & Appointments",
        },
        {
          name: "Admin Bookings Management",
          description: "Administrative booking management",
          page: "/admin/bookings",
          status: "available",
          category: "Booking & Appointments",
        },
      ],
    },
    {
      name: "Room Management",
      icon: Building,
      description: "Room configuration, types, and equipment management",
      functions: [
        {
          name: "Get All Rooms",
          description: "Retrieve all rooms with type and location information",
          endpoint: "/api/rooms",
          method: "GET",
          status: "available",
          category: "Room Management",
          returns: "Array of room objects with details",
          example: "fetch('/api/rooms')",
        },
        {
          name: "Create Room",
          description: "Add a new room to a location",
          endpoint: "/api/rooms",
          method: "POST",
          status: "available",
          category: "Room Management",
          parameters: ["location_id", "room_type_id", "name", "capacity"],
          returns: "Created room object",
        },
        {
          name: "Update Room",
          description: "Modify room details and configuration",
          endpoint: "/api/rooms",
          method: "PUT",
          status: "available",
          category: "Room Management",
          parameters: ["id", "room data"],
        },
        {
          name: "Room Types",
          description: "Manage different types of rooms",
          endpoint: "/api/room-types",
          method: "GET",
          status: "available",
          category: "Room Management",
          returns: "Array of room type objects",
        },
        {
          name: "Room Equipment Management",
          description: "Assign and manage equipment in rooms",
          endpoint: "/api/rooms/[roomId]/equipment",
          method: "GET",
          status: "available",
          category: "Room Management",
        },
        {
          name: "Room Equipment Manager",
          description: "Interface for managing room equipment",
          component: "RoomEquipmentManager",
          status: "available",
          category: "Room Management",
        },
        {
          name: "Room Booking Management",
          description: "Manage room reservations and schedules",
          component: "RoomBookingManagement",
          status: "available",
          category: "Room Management",
        },
        {
          name: "Admin Rooms Page",
          description: "Complete room administration interface",
          page: "/admin/rooms",
          status: "available",
          category: "Room Management",
        },
        {
          name: "Admin Room Bookings",
          description: "Room booking administration",
          page: "/admin/room-bookings",
          status: "available",
          category: "Room Management",
        },
      ],
    },
    {
      name: "Equipment Management",
      icon: Wrench,
      description: "Equipment catalog, maintenance, and assignment",
      functions: [
        {
          name: "Get All Equipment",
          description: "Retrieve all equipment items",
          endpoint: "/api/equipment",
          method: "GET",
          status: "available",
          category: "Equipment Management",
          returns: "Array of equipment objects",
          example: "fetch('/api/equipment')",
        },
        {
          name: "Treatment Equipment Requirements",
          description: "Manage equipment requirements for treatments",
          endpoint: "/api/treatments/[treatmentId]/equipment",
          method: "GET",
          status: "available",
          category: "Equipment Management",
        },
        {
          name: "Add Equipment Requirement",
          description: "Add equipment requirement to treatment",
          endpoint: "/api/treatments/[treatmentId]/equipment",
          method: "POST",
          status: "available",
          category: "Equipment Management",
          parameters: ["equipment_id", "is_required", "is_primary"],
        },
      ],
    },
    {
      name: "Package Management",
      icon: Package,
      description: "Treatment packages, pricing, and client package tracking",
      functions: [
        {
          name: "Package Management",
          description: "Comprehensive package management system",
          component: "PackageManagement",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Comprehensive Package Management",
          description: "Advanced package creation and management",
          component: "ComprehensivePackageManagement",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Enhanced Package Creation",
          description: "Advanced package creation interface",
          component: "EnhancedPackageCreation",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Package Purchase Flow",
          description: "Client package purchase process",
          component: "PackagePurchaseFlow",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Package Session Selector",
          description: "Select package sessions for appointments",
          component: "PackageSessionSelector",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Package Analytics Dashboard",
          description: "Analytics for package performance",
          component: "PackageAnalyticsDashboard",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Package Renewal System",
          description: "Automated package renewal management",
          component: "PackageRenewalSystem",
          status: "available",
          category: "Package Management",
        },
        {
          name: "Packages Page",
          description: "Main package management interface",
          page: "/packages",
          status: "available",
          category: "Package Management",
        },
      ],
    },
    {
      name: "Product Management",
      icon: Package,
      description: "Retail products, inventory, and sales tracking",
      functions: [
        {
          name: "Get All Products",
          description: "Retrieve all retail products",
          endpoint: "/api/products",
          method: "GET",
          status: "available",
          category: "Product Management",
          returns: "Array of product objects",
          example: "fetch('/api/products')",
        },
        {
          name: "Create Product",
          description: "Add a new retail product",
          endpoint: "/api/products",
          method: "POST",
          status: "available",
          category: "Product Management",
          parameters: ["name", "sku", "base_retail_price", "category_id"],
          returns: "Created product object",
        },
        {
          name: "Product Categories",
          description: "Manage product categories",
          endpoint: "/api/products/categories",
          method: "GET",
          status: "available",
          category: "Product Management",
          returns: "Array of product category objects",
        },
        {
          name: "Product Inventory",
          description: "Manage product inventory levels",
          endpoint: "/api/products/inventory",
          method: "GET",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Stock Adjustments",
          description: "Adjust product inventory levels",
          endpoint: "/api/products/stock-adjustments",
          method: "POST",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Product Creation Form",
          description: "Interface for creating new products",
          component: "ProductCreationForm",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Product List Management",
          description: "Manage product catalog",
          component: "ProductListManagement",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Product Categories Management",
          description: "Manage product categories",
          component: "ProductCategoriesManagement",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Inventory Dashboard",
          description: "Monitor inventory levels and alerts",
          component: "InventoryDashboard",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Low Stock Alerts",
          description: "Alert system for low inventory",
          component: "LowStockAlerts",
          status: "available",
          category: "Product Management",
        },
        {
          name: "Product Transaction History",
          description: "Track product sales and movements",
          component: "ProductTransactionHistory",
          status: "available",
          category: "Product Management",
        },
      ],
    },
    {
      name: "Analytics & Reports",
      icon: BarChart3,
      description: "Business intelligence, reporting, and performance metrics",
      functions: [
        {
          name: "Booking Analytics",
          description: "Analytics for room bookings and utilization",
          endpoint: "/api/room-bookings/analytics",
          method: "GET",
          status: "available",
          category: "Analytics & Reports",
          returns: "Booking analytics data",
        },
        {
          name: "Booking Analytics Dashboard",
          description: "Visual dashboard for booking analytics",
          component: "BookingAnalyticsDashboard",
          status: "available",
          category: "Analytics & Reports",
        },
        {
          name: "Package Analytics Dashboard",
          description: "Analytics for package performance",
          component: "PackageAnalyticsDashboard",
          status: "available",
          category: "Analytics & Reports",
        },
        {
          name: "Reports Page",
          description: "Main reporting interface",
          page: "/reports",
          status: "available",
          category: "Analytics & Reports",
        },
        {
          name: "Admin Analytics",
          description: "Administrative analytics dashboard",
          page: "/admin/analytics",
          status: "available",
          category: "Analytics & Reports",
        },
      ],
    },
    {
      name: "System Administration",
      icon: Settings,
      description: "System configuration, health monitoring, and maintenance",
      functions: [
        {
          name: "System Health Check",
          description: "Monitor overall system health",
          endpoint: "/api/system/health",
          method: "GET",
          status: "available",
          category: "System Administration",
          returns: "System health status and metrics",
        },
        {
          name: "Environment Configuration",
          description: "Check system environment settings",
          endpoint: "/api/system/environment",
          method: "GET",
          status: "available",
          category: "System Administration",
          returns: "Environment configuration status",
        },
        {
          name: "Security Check",
          description: "Validate security configuration",
          endpoint: "/api/system/security",
          method: "GET",
          status: "available",
          category: "System Administration",
          returns: "Security status and recommendations",
        },
        {
          name: "System Validation",
          description: "Comprehensive system validation",
          endpoint: "/api/system/validation",
          method: "GET",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Feature Flags",
          description: "Manage system feature toggles",
          endpoint: "/api/system/feature-flags",
          method: "GET",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Performance Metrics",
          description: "System performance monitoring",
          endpoint: "/api/system/performance",
          method: "GET",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Test Runner",
          description: "Automated system testing",
          endpoint: "/api/system/test-runner",
          method: "POST",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Environment Checker",
          description: "Validate system environment",
          component: "EnvironmentChecker",
          status: "available",
          category: "System Administration",
        },
        {
          name: "System Navigation",
          description: "Navigate system administration tools",
          component: "SystemNavigation",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Settings Page",
          description: "System settings and configuration",
          page: "/settings",
          status: "available",
          category: "System Administration",
        },
        {
          name: "System Health Page",
          description: "System health monitoring dashboard",
          page: "/system-health",
          status: "available",
          category: "System Administration",
        },
        {
          name: "System Status Page",
          description: "Overall system status overview",
          page: "/system-status",
          status: "available",
          category: "System Administration",
        },
        {
          name: "System Overview",
          description: "Comprehensive system overview",
          page: "/system-overview",
          status: "available",
          category: "System Administration",
        },
        {
          name: "System Audit",
          description: "System audit and compliance checking",
          page: "/system-audit",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Environment Setup",
          description: "System environment configuration",
          page: "/environment-setup",
          status: "available",
          category: "System Administration",
        },
        {
          name: "Implementation Roadmap",
          description: "System implementation guidance",
          page: "/implementation-roadmap",
          status: "available",
          category: "System Administration",
        },
      ],
    },
  ]

  const allFunctions = functionCategories.flatMap((category) => category.functions)

  const filteredFunctions = allFunctions.filter((func) => {
    const matchesSearch =
      searchTerm === "" ||
      func.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      func.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      func.category.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "all" || func.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-100 text-green-800">Available</Badge>
      case "partial":
        return <Badge className="bg-yellow-100 text-yellow-800">Partial</Badge>
      case "missing":
        return <Badge className="bg-red-100 text-red-800">Missing</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "partial":
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case "missing":
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return <Activity className="h-4 w-4 text-gray-400" />
    }
  }

  const handleFunctionClick = (func: SystemFunction) => {
    setSelectedFunction(func)
    setShowFunctionDialog(true)
  }

  const testFunction = async (func: SystemFunction) => {
    if (func.endpoint && func.method) {
      try {
        const response = await fetch(func.endpoint, {
          method: func.method,
          headers: func.method === "POST" ? { "Content-Type": "application/json" } : {},
        })
        const data = await response.json()
        toast.success(`${func.name} test successful`)
        console.log("Function test result:", data)
      } catch (error) {
        toast.error(`${func.name} test failed`)
        console.error("Function test error:", error)
      }
    } else if (func.page) {
      window.open(func.page, "_blank")
    } else {
      toast.info(`${func.name} is a component - check the UI`)
    }
  }

  const statusCounts = {
    available: allFunctions.filter((f) => f.status === "available").length,
    partial: allFunctions.filter((f) => f.status === "partial").length,
    missing: allFunctions.filter((f) => f.status === "missing").length,
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Function Explorer</h1>
          <p className="text-muted-foreground">Explore all available system functions and APIs</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-green-100 text-green-800">{statusCounts.available} Available</Badge>
          <Badge className="bg-yellow-100 text-yellow-800">{statusCounts.partial} Partial</Badge>
          <Badge className="bg-red-100 text-red-800">{statusCounts.missing} Missing</Badge>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search functions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {functionCategories.map((category) => (
              <SelectItem key={category.name} value={category.name}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Function Categories Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {functionCategories.map((category) => {
          const Icon = category.icon
          const categoryFunctions = category.functions
          const availableCount = categoryFunctions.filter((f) => f.status === "available").length
          const totalCount = categoryFunctions.length

          return (
            <Card
              key={category.name}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedCategory(category.name)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5" />
                    <CardTitle className="text-base">{category.name}</CardTitle>
                  </div>
                  <Badge variant="outline">
                    {availableCount}/{totalCount}
                  </Badge>
                </div>
                <CardDescription className="text-sm">{category.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex justify-between text-sm">
                  <span className="text-green-600">{availableCount} Available</span>
                  <span className="text-gray-500">{totalCount} Total</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Functions List */}
      <Card>
        <CardHeader>
          <CardTitle>
            Functions ({filteredFunctions.length}){selectedCategory !== "all" && ` - ${selectedCategory}`}
          </CardTitle>
          <CardDescription>Click on any function to view details and test it</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px]">
            <div className="space-y-2">
              {filteredFunctions.map((func, index) => (
                <Card
                  key={index}
                  className="cursor-pointer hover:shadow-sm transition-shadow"
                  onClick={() => handleFunctionClick(func)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusIcon(func.status)}
                          <h4 className="font-medium">{func.name}</h4>
                          {getStatusBadge(func.status)}
                          <Badge variant="outline" className="text-xs">
                            {func.category}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{func.description}</p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          {func.endpoint && (
                            <span className="flex items-center gap-1">
                              <Code className="h-3 w-3" />
                              {func.method} {func.endpoint}
                            </span>
                          )}
                          {func.component && (
                            <span className="flex items-center gap-1">
                              <Package className="h-3 w-3" />
                              Component: {func.component}
                            </span>
                          )}
                          {func.page && (
                            <span className="flex items-center gap-1">
                              <ExternalLink className="h-3 w-3" />
                              Page: {func.page}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            testFunction(func)
                          }}
                          disabled={func.status === "missing"}
                        >
                          <Play className="h-3 w-3 mr-1" />
                          Test
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleFunctionClick(func)
                          }}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Function Details Dialog */}
      <Dialog open={showFunctionDialog} onOpenChange={setShowFunctionDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedFunction && getStatusIcon(selectedFunction.status)}
              {selectedFunction?.name}
            </DialogTitle>
            <DialogDescription>{selectedFunction?.description}</DialogDescription>
          </DialogHeader>

          {selectedFunction && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {getStatusBadge(selectedFunction.status)}
                <Badge variant="outline">{selectedFunction.category}</Badge>
              </div>

              {selectedFunction.endpoint && (
                <div>
                  <h4 className="font-medium mb-2">API Endpoint</h4>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <code className="text-sm">
                      {selectedFunction.method} {selectedFunction.endpoint}
                    </code>
                  </div>
                </div>
              )}

              {selectedFunction.parameters && (
                <div>
                  <h4 className="font-medium mb-2">Parameters</h4>
                  <div className="space-y-1">
                    {selectedFunction.parameters.map((param, index) => (
                      <Badge key={index} variant="outline" className="mr-2">
                        {param}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedFunction.returns && (
                <div>
                  <h4 className="font-medium mb-2">Returns</h4>
                  <p className="text-sm text-gray-600">{selectedFunction.returns}</p>
                </div>
              )}

              {selectedFunction.example && (
                <div>
                  <h4 className="font-medium mb-2">Example</h4>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <code className="text-sm">{selectedFunction.example}</code>
                  </div>
                </div>
              )}

              {selectedFunction.component && (
                <div>
                  <h4 className="font-medium mb-2">Component</h4>
                  <p className="text-sm text-gray-600">
                    React component: <code>{selectedFunction.component}</code>
                  </p>
                </div>
              )}

              {selectedFunction.page && (
                <div>
                  <h4 className="font-medium mb-2">Page</h4>
                  <div className="flex items-center gap-2">
                    <code className="text-sm">{selectedFunction.page}</code>
                    <Button variant="outline" size="sm" onClick={() => window.open(selectedFunction.page, "_blank")}>
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Open
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => testFunction(selectedFunction)}
                  disabled={selectedFunction.status === "missing"}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Test Function
                </Button>
                <Button onClick={() => setShowFunctionDialog(false)}>Close</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
