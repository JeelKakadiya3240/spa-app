"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Circle, Clock, Database, Shield, AlertTriangle, Target } from "lucide-react"

interface Task {
  id: string
  title: string
  description: string
  status: "completed" | "in-progress" | "pending" | "blocked"
  priority: "high" | "medium" | "low"
  estimatedHours: number
  dependencies?: string[]
  category: string
}

interface Phase {
  id: string
  title: string
  description: string
  status: "completed" | "in-progress" | "pending"
  progress: number
  tasks: Task[]
}

export default function ImplementationRoadmapPage() {
  const phases: Phase[] = [
    {
      id: "phase-1",
      title: "Phase 1: Foundation & Infrastructure",
      description: "Set up core infrastructure, database, and basic authentication",
      status: "in-progress",
      progress: 75,
      tasks: [
        {
          id: "env-setup",
          title: "Environment Configuration",
          description: "Set up all required environment variables and Supabase connection",
          status: "completed",
          priority: "high",
          estimatedHours: 2,
          category: "infrastructure",
        },
        {
          id: "database-schema",
          title: "Database Schema Setup",
          description: "Create and populate all required database tables with proper relationships",
          status: "completed",
          priority: "high",
          estimatedHours: 8,
          category: "infrastructure",
        },
        {
          id: "basic-auth",
          title: "Basic Authentication",
          description: "Implement user login/logout with Supabase Auth",
          status: "completed",
          priority: "high",
          estimatedHours: 4,
          category: "authentication",
        },
        {
          id: "api-security",
          title: "API Security Implementation",
          description: "Add authentication middleware and input validation to all API routes",
          status: "pending",
          priority: "high",
          estimatedHours: 6,
          category: "security",
          dependencies: ["basic-auth"],
        },
        {
          id: "data-validation",
          title: "Data Validation Layer",
          description: "Implement Zod schemas for all API endpoints and forms",
          status: "pending",
          priority: "medium",
          estimatedHours: 4,
          category: "security",
        },
      ],
    },
    {
      id: "phase-2",
      title: "Phase 2: Core Business Logic",
      description: "Implement location management, treatments, and room systems",
      status: "in-progress",
      progress: 60,
      tasks: [
        {
          id: "location-management",
          title: "Location Management System",
          description: "Complete CRUD operations for locations with staff assignments",
          status: "completed",
          priority: "high",
          estimatedHours: 6,
          category: "business-logic",
        },
        {
          id: "treatment-system",
          title: "Treatment & Category System",
          description: "Implement treatment management with categories and pricing",
          status: "completed",
          priority: "high",
          estimatedHours: 8,
          category: "business-logic",
        },
        {
          id: "room-system",
          title: "Room & Equipment System",
          description: "Complete room management with equipment tracking",
          status: "in-progress",
          priority: "high",
          estimatedHours: 10,
          category: "business-logic",
        },
        {
          id: "availability-system",
          title: "Room Availability System",
          description: "Fix and optimize room availability checking logic",
          status: "blocked",
          priority: "high",
          estimatedHours: 8,
          category: "booking",
          dependencies: ["room-system"],
        },
        {
          id: "user-management",
          title: "Staff & Client Management",
          description: "Complete user management system with role-based access",
          status: "in-progress",
          priority: "medium",
          estimatedHours: 12,
          category: "user-management",
        },
      ],
    },
    {
      id: "phase-3",
      title: "Phase 3: Booking & Appointment System",
      description: "Build comprehensive booking system with real-time availability",
      status: "pending",
      progress: 25,
      tasks: [
        {
          id: "appointment-booking",
          title: "Appointment Booking Engine",
          description: "Build complete appointment booking with conflict detection",
          status: "pending",
          priority: "high",
          estimatedHours: 16,
          category: "booking",
          dependencies: ["availability-system", "treatment-system"],
        },
        {
          id: "package-system",
          title: "Package & Membership System",
          description: "Implement treatment packages and membership management",
          status: "pending",
          priority: "medium",
          estimatedHours: 20,
          category: "business-logic",
        },
        {
          id: "calendar-integration",
          title: "Calendar Integration",
          description: "Add calendar views and scheduling interfaces",
          status: "pending",
          priority: "medium",
          estimatedHours: 12,
          category: "ui-ux",
        },
        {
          id: "notification-system",
          title: "Notification System",
          description: "Email and SMS notifications for appointments",
          status: "pending",
          priority: "low",
          estimatedHours: 8,
          category: "communication",
        },
      ],
    },
    {
      id: "phase-4",
      title: "Phase 4: Advanced Features & Polish",
      description: "Add reporting, analytics, and production optimizations",
      status: "pending",
      progress: 0,
      tasks: [
        {
          id: "reporting-system",
          title: "Reporting & Analytics",
          description: "Build comprehensive reporting dashboard",
          status: "pending",
          priority: "medium",
          estimatedHours: 16,
          category: "analytics",
        },
        {
          id: "inventory-management",
          title: "Inventory Management",
          description: "Complete product and inventory tracking system",
          status: "pending",
          priority: "low",
          estimatedHours: 12,
          category: "business-logic",
        },
        {
          id: "mobile-optimization",
          title: "Mobile Optimization",
          description: "Optimize all interfaces for mobile devices",
          status: "pending",
          priority: "medium",
          estimatedHours: 10,
          category: "ui-ux",
        },
        {
          id: "performance-optimization",
          title: "Performance Optimization",
          description: "Database optimization, caching, and performance tuning",
          status: "pending",
          priority: "medium",
          estimatedHours: 8,
          category: "performance",
        },
        {
          id: "testing-suite",
          title: "Comprehensive Testing",
          description: "Unit tests, integration tests, and E2E testing",
          status: "pending",
          priority: "high",
          estimatedHours: 20,
          category: "testing",
        },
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500"
      case "in-progress":
        return "bg-blue-500"
      case "blocked":
        return "bg-red-500"
      default:
        return "bg-gray-400"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "destructive"
      case "medium":
        return "default"
      default:
        return "secondary"
    }
  }

  const totalTasks = phases.reduce((sum, phase) => sum + phase.tasks.length, 0)
  const completedTasks = phases.reduce(
    (sum, phase) => sum + phase.tasks.filter((task) => task.status === "completed").length,
    0,
  )
  const overallProgress = Math.round((completedTasks / totalTasks) * 100)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Implementation Roadmap</h1>
          <p className="text-gray-600">4-phase development plan for the spa management system</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">{overallProgress}%</div>
          <div className="text-sm text-gray-600">Overall Progress</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTasks}</div>
            <p className="text-xs text-muted-foreground">Across all phases</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{completedTasks}</div>
            <p className="text-xs text-muted-foreground">Tasks finished</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {phases.reduce(
                (sum, phase) => sum + phase.tasks.filter((task) => task.status === "in-progress").length,
                0,
              )}
            </div>
            <p className="text-xs text-muted-foreground">Currently working</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remaining</CardTitle>
            <Circle className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{totalTasks - completedTasks}</div>
            <p className="text-xs text-muted-foreground">Tasks pending</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Development Phases</CardTitle>
          <CardDescription>Detailed breakdown of implementation phases and tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {phases.map((phase, phaseIndex) => (
              <div key={phase.id} className="border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${getStatusColor(phase.status)}`}
                    >
                      {phaseIndex + 1}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">{phase.title}</h3>
                      <p className="text-gray-600 text-sm">{phase.description}</p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      phase.status === "completed"
                        ? "default"
                        : phase.status === "in-progress"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {phase.status.replace("-", " ")}
                  </Badge>
                </div>

                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Progress</span>
                    <span>{phase.progress}%</span>
                  </div>
                  <Progress value={phase.progress} className="h-2" />
                </div>

                <div className="grid gap-3">
                  {phase.tasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(task.status)}
                        <div>
                          <div className="font-medium">{task.title}</div>
                          <div className="text-sm text-gray-600">{task.description}</div>
                          {task.dependencies && task.dependencies.length > 0 && (
                            <div className="text-xs text-gray-500 mt-1">Depends on: {task.dependencies.join(", ")}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getPriorityColor(task.priority)}>{task.priority}</Badge>
                        <span className="text-sm text-gray-500">{task.estimatedHours}h</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Next Priority Actions</CardTitle>
          <CardDescription>Immediate tasks to focus on based on current system state</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 border rounded-lg border-red-200 bg-red-50">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <div className="font-medium">Fix Room Availability API</div>
                <div className="text-sm text-gray-600">
                  The availability checking system is currently failing with "date parameter required" error
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 border rounded-lg border-orange-200 bg-orange-50">
              <Shield className="h-5 w-5 text-orange-500" />
              <div>
                <div className="font-medium">Implement API Security</div>
                <div className="text-sm text-gray-600">
                  Add authentication middleware and input validation to all API endpoints
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 border rounded-lg border-blue-200 bg-blue-50">
              <Database className="h-5 w-5 text-blue-500" />
              <div>
                <div className="font-medium">Complete Room Equipment System</div>
                <div className="text-sm text-gray-600">
                  Finish the room equipment management and requirements system
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
