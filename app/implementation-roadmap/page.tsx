"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  Circle,
  Clock,
  AlertTriangle,
  Target,
  Zap,
  Shield,
  Rocket,
  Database,
  Server,
  Users,
  Calendar,
  Settings,
  Package,
  BarChart3,
  Globe,
} from "lucide-react"

interface RoadmapItem {
  id: string
  title: string
  description: string
  priority: "critical" | "high" | "medium" | "low"
  status: "completed" | "in-progress" | "pending" | "blocked"
  estimatedHours: number
  dependencies?: string[]
  category: string
  phase: number
  tasks: string[]
  acceptanceCriteria: string[]
}

export default function ImplementationRoadmapPage() {
  const [selectedPhase, setSelectedPhase] = useState(1)

  const roadmapItems: RoadmapItem[] = [
    // Phase 1: Foundation & Core Infrastructure
    {
      id: "env-setup",
      title: "Environment Setup & Configuration",
      description: "Set up development environment with proper environment variables and database connections",
      priority: "critical",
      status: "completed",
      estimatedHours: 2,
      category: "Infrastructure",
      phase: 1,
      tasks: [
        "Configure .env.local with Supabase credentials",
        "Test database connection",
        "Verify API endpoints are accessible",
        "Set up development server",
      ],
      acceptanceCriteria: [
        "All environment variables are properly set",
        "Database connection is successful",
        "API health check passes",
        "Development server runs without errors",
      ],
    },
    {
      id: "database-schema",
      title: "Database Schema Implementation",
      description: "Create and populate all required database tables with proper relationships",
      priority: "critical",
      status: "in-progress",
      estimatedHours: 8,
      category: "Database",
      phase: 1,
      dependencies: ["env-setup"],
      tasks: [
        "Run database schema creation scripts",
        "Set up foreign key relationships",
        "Create indexes for performance",
        "Populate sample data for testing",
        "Verify data integrity constraints",
      ],
      acceptanceCriteria: [
        "All tables exist with correct structure",
        "Foreign key relationships are properly established",
        "Sample data is available for testing",
        "Database queries execute without errors",
      ],
    },
    {
      id: "core-apis",
      title: "Core API Endpoints",
      description: "Implement and test all basic CRUD operations for core entities",
      priority: "critical",
      status: "in-progress",
      estimatedHours: 12,
      category: "Backend",
      phase: 1,
      dependencies: ["database-schema"],
      tasks: [
        "Implement Locations API (CRUD)",
        "Implement Clients API (CRUD)",
        "Implement Treatments API (CRUD)",
        "Implement Rooms API (CRUD)",
        "Add proper error handling",
        "Add input validation",
      ],
      acceptanceCriteria: [
        "All CRUD operations work correctly",
        "Proper error responses are returned",
        "Input validation prevents invalid data",
        "API responses follow consistent format",
      ],
    },
    {
      id: "basic-ui",
      title: "Basic Admin Interface",
      description: "Create functional admin interface for managing core entities",
      priority: "high",
      status: "pending",
      estimatedHours: 16,
      category: "Frontend",
      phase: 1,
      dependencies: ["core-apis"],
      tasks: [
        "Create location management interface",
        "Create client management interface",
        "Create treatment management interface",
        "Create room management interface",
        "Add form validation",
        "Implement data tables with sorting/filtering",
      ],
      acceptanceCriteria: [
        "Admin can manage all core entities",
        "Forms have proper validation",
        "Data is displayed in organized tables",
        "CRUD operations work through the UI",
      ],
    },

    // Phase 2: Booking System Core
    {
      id: "room-booking-system",
      title: "Room Booking System",
      description: "Implement core room booking functionality with availability checking",
      priority: "critical",
      status: "pending",
      estimatedHours: 20,
      category: "Booking",
      phase: 2,
      dependencies: ["core-apis"],
      tasks: [
        "Implement room availability checking",
        "Create booking creation API",
        "Add booking conflict detection",
        "Implement booking cancellation",
        "Add booking status management",
        "Create booking history tracking",
      ],
      acceptanceCriteria: [
        "Rooms can be booked without conflicts",
        "Availability is accurately calculated",
        "Bookings can be cancelled and modified",
        "Booking history is maintained",
      ],
    },
    {
      id: "appointment-system",
      title: "Appointment Management System",
      description: "Link appointments with room bookings and treatments",
      priority: "critical",
      status: "pending",
      estimatedHours: 18,
      category: "Booking",
      phase: 2,
      dependencies: ["room-booking-system"],
      tasks: [
        "Create appointment booking flow",
        "Link appointments to room bookings",
        "Implement treatment scheduling",
        "Add staff assignment to appointments",
        "Create appointment notifications",
        "Implement appointment reminders",
      ],
      acceptanceCriteria: [
        "Appointments are properly linked to rooms",
        "Staff can be assigned to appointments",
        "Clients receive booking confirmations",
        "Appointment conflicts are prevented",
      ],
    },
    {
      id: "equipment-management",
      title: "Equipment & Requirements System",
      description: "Manage equipment requirements for treatments and room assignments",
      priority: "high",
      status: "pending",
      estimatedHours: 12,
      category: "Business Logic",
      phase: 2,
      dependencies: ["appointment-system"],
      tasks: [
        "Define treatment equipment requirements",
        "Track room equipment inventory",
        "Implement equipment availability checking",
        "Add equipment maintenance tracking",
        "Create equipment usage reports",
      ],
      acceptanceCriteria: [
        "Equipment requirements are enforced",
        "Equipment availability is tracked",
        "Maintenance schedules are managed",
        "Usage reports are generated",
      ],
    },
    {
      id: "client-booking-interface",
      title: "Client Booking Interface",
      description: "Create user-friendly booking interface for clients",
      priority: "high",
      status: "pending",
      estimatedHours: 24,
      category: "Frontend",
      phase: 2,
      dependencies: ["appointment-system"],
      tasks: [
        "Design booking flow UI/UX",
        "Implement treatment selection",
        "Add location and time selection",
        "Create booking confirmation process",
        "Add client account management",
        "Implement booking history for clients",
      ],
      acceptanceCriteria: [
        "Clients can easily book appointments",
        "Booking process is intuitive",
        "Clients can manage their bookings",
        "Booking confirmations are clear",
      ],
    },

    // Phase 3: Advanced Features
    {
      id: "package-system",
      title: "Treatment Packages & Sessions",
      description: "Implement package-based treatments with session tracking",
      priority: "medium",
      status: "pending",
      estimatedHours: 16,
      category: "Business Logic",
      phase: 3,
      dependencies: ["client-booking-interface"],
      tasks: [
        "Create package definition system",
        "Implement session tracking",
        "Add package purchase flow",
        "Create package usage analytics",
        "Implement package renewals",
        "Add package pricing management",
      ],
      acceptanceCriteria: [
        "Packages can be created and managed",
        "Sessions are properly tracked",
        "Clients can purchase packages",
        "Package analytics are available",
      ],
    },
    {
      id: "inventory-management",
      title: "Product & Inventory Management",
      description: "Manage products, inventory, and sales tracking",
      priority: "medium",
      status: "pending",
      estimatedHours: 20,
      category: "Business Logic",
      phase: 3,
      dependencies: ["package-system"],
      tasks: [
        "Create product catalog system",
        "Implement inventory tracking",
        "Add low stock alerts",
        "Create sales transaction system",
        "Implement product categories",
        "Add supplier management",
      ],
      acceptanceCriteria: [
        "Products are properly cataloged",
        "Inventory levels are tracked",
        "Sales are recorded accurately",
        "Low stock alerts work correctly",
      ],
    },
    {
      id: "analytics-reporting",
      title: "Analytics & Reporting System",
      description: "Comprehensive analytics and reporting for business insights",
      priority: "medium",
      status: "pending",
      estimatedHours: 18,
      category: "Analytics",
      phase: 3,
      dependencies: ["inventory-management"],
      tasks: [
        "Create booking analytics dashboard",
        "Implement revenue reporting",
        "Add client behavior analytics",
        "Create staff performance metrics",
        "Implement custom report builder",
        "Add data export functionality",
      ],
      acceptanceCriteria: [
        "Key metrics are visualized",
        "Reports can be generated and exported",
        "Analytics provide actionable insights",
        "Data is accurate and up-to-date",
      ],
    },
    {
      id: "notification-system",
      title: "Notification & Communication System",
      description: "Automated notifications and communication features",
      priority: "medium",
      status: "pending",
      estimatedHours: 14,
      category: "Communication",
      phase: 3,
      dependencies: ["analytics-reporting"],
      tasks: [
        "Implement email notifications",
        "Add SMS notifications (optional)",
        "Create appointment reminders",
        "Add booking confirmations",
        "Implement promotional campaigns",
        "Create notification preferences",
      ],
      acceptanceCriteria: [
        "Notifications are sent reliably",
        "Clients receive timely reminders",
        "Notification preferences are respected",
        "Communication is professional",
      ],
    },

    // Phase 4: Security & Optimization
    {
      id: "authentication-system",
      title: "Authentication & Authorization",
      description: "Implement secure authentication and role-based access control",
      priority: "critical",
      status: "pending",
      estimatedHours: 16,
      category: "Security",
      phase: 4,
      dependencies: ["notification-system"],
      tasks: [
        "Implement user authentication",
        "Add role-based access control",
        "Create secure session management",
        "Add password security policies",
        "Implement two-factor authentication",
        "Add audit logging",
      ],
      acceptanceCriteria: [
        "Users can securely log in",
        "Roles and permissions work correctly",
        "Sessions are managed securely",
        "Security policies are enforced",
      ],
    },
    {
      id: "performance-optimization",
      title: "Performance Optimization",
      description: "Optimize database queries, API responses, and UI performance",
      priority: "high",
      status: "pending",
      estimatedHours: 12,
      category: "Performance",
      phase: 4,
      dependencies: ["authentication-system"],
      tasks: [
        "Optimize database queries",
        "Implement API response caching",
        "Add database indexing",
        "Optimize frontend bundle size",
        "Implement lazy loading",
        "Add performance monitoring",
      ],
      acceptanceCriteria: [
        "Page load times are under 3 seconds",
        "API responses are under 500ms",
        "Database queries are optimized",
        "Performance metrics are monitored",
      ],
    },
    {
      id: "testing-qa",
      title: "Testing & Quality Assurance",
      description: "Comprehensive testing suite and quality assurance processes",
      priority: "high",
      status: "pending",
      estimatedHours: 20,
      category: "Quality",
      phase: 4,
      dependencies: ["performance-optimization"],
      tasks: [
        "Write unit tests for core functions",
        "Create integration tests for APIs",
        "Add end-to-end testing",
        "Implement automated testing pipeline",
        "Create test data management",
        "Add error monitoring",
      ],
      acceptanceCriteria: [
        "Test coverage is above 80%",
        "All critical paths are tested",
        "Automated tests run on deployment",
        "Errors are monitored and reported",
      ],
    },
    {
      id: "deployment-production",
      title: "Production Deployment",
      description: "Deploy to production with monitoring and backup systems",
      priority: "critical",
      status: "pending",
      estimatedHours: 8,
      category: "Deployment",
      phase: 4,
      dependencies: ["testing-qa"],
      tasks: [
        "Set up production environment",
        "Configure production database",
        "Implement backup systems",
        "Add monitoring and alerting",
        "Create deployment pipeline",
        "Document deployment process",
      ],
      acceptanceCriteria: [
        "Application runs in production",
        "Backups are automated",
        "Monitoring is active",
        "Deployment process is documented",
      ],
    },
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "in-progress":
        return <Clock className="h-5 w-5 text-blue-500" />
      case "blocked":
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      default:
        return <Circle className="h-5 w-5 text-gray-400" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "destructive"
      case "high":
        return "default"
      case "medium":
        return "secondary"
      case "low":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Infrastructure":
        return <Server className="h-4 w-4" />
      case "Database":
        return <Database className="h-4 w-4" />
      case "Backend":
        return <Settings className="h-4 w-4" />
      case "Frontend":
        return <Users className="h-4 w-4" />
      case "Booking":
        return <Calendar className="h-4 w-4" />
      case "Business Logic":
        return <Target className="h-4 w-4" />
      case "Analytics":
        return <BarChart3 className="h-4 w-4" />
      case "Communication":
        return <Globe className="h-4 w-4" />
      case "Security":
        return <Shield className="h-4 w-4" />
      case "Performance":
        return <Zap className="h-4 w-4" />
      case "Quality":
        return <CheckCircle className="h-4 w-4" />
      case "Deployment":
        return <Rocket className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const phases = [
    {
      number: 1,
      title: "Foundation & Core Infrastructure",
      description: "Essential setup and basic functionality",
      icon: <Database className="h-5 w-5" />,
    },
    {
      number: 2,
      title: "Booking System Core",
      description: "Core booking and appointment functionality",
      icon: <Calendar className="h-5 w-5" />,
    },
    {
      number: 3,
      title: "Advanced Features",
      description: "Packages, inventory, and analytics",
      icon: <BarChart3 className="h-5 w-5" />,
    },
    {
      number: 4,
      title: "Security & Optimization",
      description: "Security, performance, and production readiness",
      icon: <Shield className="h-5 w-5" />,
    },
  ]

  const getPhaseItems = (phase: number) => roadmapItems.filter((item) => item.phase === phase)
  const getPhaseProgress = (phase: number) => {
    const items = getPhaseItems(phase)
    const completed = items.filter((item) => item.status === "completed").length
    return items.length > 0 ? (completed / items.length) * 100 : 0
  }

  const totalItems = roadmapItems.length
  const completedItems = roadmapItems.filter((item) => item.status === "completed").length
  const inProgressItems = roadmapItems.filter((item) => item.status === "in-progress").length
  const totalHours = roadmapItems.reduce((sum, item) => sum + item.estimatedHours, 0)
  const completedHours = roadmapItems
    .filter((item) => item.status === "completed")
    .reduce((sum, item) => sum + item.estimatedHours, 0)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Implementation Roadmap</h1>
          <p className="text-muted-foreground">4-phase development plan for the spa management system</p>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalItems}</div>
            <p className="text-xs text-muted-foreground">Implementation items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{completedItems}</div>
            <p className="text-xs text-muted-foreground">Items completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{inProgressItems}</div>
            <p className="text-xs text-muted-foreground">Items in progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estimated Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {completedHours}/{totalHours}
            </div>
            <p className="text-xs text-muted-foreground">Hours completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Phase Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Phase Overview</CardTitle>
          <CardDescription>Progress across all development phases</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {phases.map((phase) => (
              <div
                key={phase.number}
                className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                  selectedPhase === phase.number
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setSelectedPhase(phase.number)}
              >
                <div className="flex items-center gap-2 mb-2">
                  {phase.icon}
                  <span className="font-medium">Phase {phase.number}</span>
                </div>
                <h3 className="font-semibold text-sm mb-1">{phase.title}</h3>
                <p className="text-xs text-muted-foreground mb-3">{phase.description}</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Progress</span>
                    <span>{Math.round(getPhaseProgress(phase.number))}%</span>
                  </div>
                  <Progress value={getPhaseProgress(phase.number)} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Phase Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {phases.find((p) => p.number === selectedPhase)?.icon}
            Phase {selectedPhase}: {phases.find((p) => p.number === selectedPhase)?.title}
          </CardTitle>
          <CardDescription>{phases.find((p) => p.number === selectedPhase)?.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {getPhaseItems(selectedPhase).map((item) => (
              <Card key={item.id} className={item.status === "blocked" ? "border-red-200" : ""}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      {getStatusIcon(item.status)}
                      {getCategoryIcon(item.category)}
                      {item.title}
                      <Badge variant={getPriorityColor(item.priority)}>{item.priority}</Badge>
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{item.estimatedHours}h</Badge>
                      <Badge variant={item.status === "completed" ? "default" : "secondary"}>{item.status}</Badge>
                    </div>
                  </div>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {item.dependencies && item.dependencies.length > 0 && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Dependencies:</strong> {item.dependencies.join(", ")}
                        </AlertDescription>
                      </Alert>
                    )}

                    <div>
                      <h4 className="font-medium mb-2">Tasks:</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {item.tasks.map((task, index) => (
                          <li key={index}>{task}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Acceptance Criteria:</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {item.acceptanceCriteria.map((criteria, index) => (
                          <li key={index}>{criteria}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Next Steps */}
      <Card>
        <CardHeader>
          <CardTitle>Immediate Next Steps</CardTitle>
          <CardDescription>Priority items to focus on next</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {roadmapItems
              .filter(
                (item) => item.status === "in-progress" || (item.status === "pending" && item.priority === "critical"),
              )
              .slice(0, 3)
              .map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(item.status)}
                    {getCategoryIcon(item.category)}
                    <span className="font-medium">{item.title}</span>
                    <Badge variant={getPriorityColor(item.priority)}>{item.priority}</Badge>
                  </div>
                  <Badge variant="outline">{item.estimatedHours}h</Badge>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
