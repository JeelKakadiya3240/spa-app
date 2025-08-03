"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CheckCircle,
  Clock,
  AlertTriangle,
  Target,
  Calendar,
  Users,
  Shield,
  Database,
  Settings,
  TrendingUp,
  Rocket,
} from "lucide-react"

interface RoadmapItem {
  id: string
  title: string
  description: string
  priority: "critical" | "high" | "medium" | "low"
  effort: "small" | "medium" | "large"
  status: "not-started" | "in-progress" | "completed"
  dependencies?: string[]
  estimatedDays: number
  category: string
}

export default function ImplementationRoadmapPage() {
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItem[]>([
    // Phase 1: Core Stabilization (Weeks 1-2)
    {
      id: "env-setup",
      title: "Environment Variables Setup",
      description: "Configure all required environment variables and database connections",
      priority: "critical",
      effort: "small",
      status: "completed",
      estimatedDays: 1,
      category: "phase-1",
    },
    {
      id: "api-security",
      title: "API Security Implementation",
      description: "Add authentication middleware and role-based access control to all API routes",
      priority: "critical",
      effort: "medium",
      status: "not-started",
      estimatedDays: 3,
      category: "phase-1",
    },
    {
      id: "data-validation",
      title: "Data Validation & Sanitization",
      description: "Implement comprehensive input validation using Zod schemas",
      priority: "critical",
      effort: "medium",
      status: "not-started",
      dependencies: ["api-security"],
      estimatedDays: 2,
      category: "phase-1",
    },
    {
      id: "error-handling",
      title: "Error Handling & Logging",
      description: "Implement consistent error handling and logging across the application",
      priority: "high",
      effort: "medium",
      status: "not-started",
      estimatedDays: 2,
      category: "phase-1",
    },
    {
      id: "database-optimization",
      title: "Database Query Optimization",
      description: "Optimize slow queries and add proper indexing",
      priority: "high",
      effort: "medium",
      status: "not-started",
      estimatedDays: 3,
      category: "phase-1",
    },
    {
      id: "api-testing",
      title: "API Testing Suite",
      description: "Create comprehensive API tests for all endpoints",
      priority: "high",
      effort: "large",
      status: "not-started",
      dependencies: ["api-security", "data-validation"],
      estimatedDays: 4,
      category: "phase-1",
    },

    // Phase 2: Enhanced Booking System (Weeks 3-4)
    {
      id: "booking-workflow",
      title: "Complete Booking Workflow",
      description: "Implement end-to-end appointment booking with conflict detection",
      priority: "critical",
      effort: "large",
      status: "not-started",
      dependencies: ["api-security"],
      estimatedDays: 5,
      category: "phase-2",
    },
    {
      id: "recurring-appointments",
      title: "Recurring Appointments",
      description: "Add support for recurring appointment scheduling",
      priority: "high",
      effort: "large",
      status: "not-started",
      dependencies: ["booking-workflow"],
      estimatedDays: 4,
      category: "phase-2",
    },
    {
      id: "waitlist-system",
      title: "Waitlist Management",
      description: "Implement waitlist for fully booked time slots",
      priority: "medium",
      effort: "medium",
      status: "not-started",
      dependencies: ["booking-workflow"],
      estimatedDays: 3,
      category: "phase-2",
    },
    {
      id: "group-appointments",
      title: "Group Appointments",
      description: "Support for group bookings and multi-client appointments",
      priority: "medium",
      effort: "large",
      status: "not-started",
      dependencies: ["booking-workflow"],
      estimatedDays: 4,
      category: "phase-2",
    },
    {
      id: "automated-reminders",
      title: "Automated Reminders",
      description: "Email and SMS reminders for upcoming appointments",
      priority: "high",
      effort: "medium",
      status: "not-started",
      dependencies: ["booking-workflow"],
      estimatedDays: 3,
      category: "phase-2",
    },
    {
      id: "calendar-integration",
      title: "Calendar Integration",
      description: "Sync with Google Calendar, Outlook, and other calendar systems",
      priority: "medium",
      effort: "medium",
      status: "not-started",
      dependencies: ["booking-workflow"],
      estimatedDays: 3,
      category: "phase-2",
    },

    // Phase 3: Business Operations (Weeks 5-7)
    {
      id: "staff-management",
      title: "Staff Management System",
      description: "Complete staff scheduling, availability, and role management",
      priority: "high",
      effort: "large",
      status: "not-started",
      dependencies: ["api-security"],
      estimatedDays: 6,
      category: "phase-3",
    },
    {
      id: "client-history",
      title: "Client History & Preferences",
      description: "Detailed client profiles with treatment history and preferences",
      priority: "high",
      effort: "medium",
      status: "not-started",
      dependencies: ["data-validation"],
      estimatedDays: 4,
      category: "phase-3",
    },
    {
      id: "payment-gateway",
      title: "Payment Gateway Integration",
      description: "Integrate Stripe/PayPal for online payments and deposits",
      priority: "high",
      effort: "large",
      status: "not-started",
      dependencies: ["api-security", "booking-workflow"],
      estimatedDays: 5,
      category: "phase-3",
    },
    {
      id: "inventory-management",
      title: "Advanced Inventory Management",
      description: "Product tracking, low stock alerts, and automatic reordering",
      priority: "medium",
      effort: "large",
      status: "not-started",
      dependencies: ["staff-management"],
      estimatedDays: 5,
      category: "phase-3",
    },
    {
      id: "financial-reporting",
      title: "Financial Reporting",
      description: "Revenue reports, staff performance, and business analytics",
      priority: "medium",
      effort: "large",
      status: "not-started",
      dependencies: ["payment-gateway"],
      estimatedDays: 4,
      category: "phase-3",
    },
    {
      id: "package-system",
      title: "Treatment Packages",
      description: "Complete package creation, purchase, and session tracking",
      priority: "medium",
      effort: "large",
      status: "not-started",
      dependencies: ["payment-gateway"],
      estimatedDays: 5,
      category: "phase-3",
    },

    // Phase 4: Advanced Features (Weeks 8-10)
    {
      id: "mobile-optimization",
      title: "Mobile App Development",
      description: "Native mobile app or PWA for clients and staff",
      priority: "medium",
      effort: "large",
      status: "not-started",
      dependencies: ["booking-workflow", "client-history"],
      estimatedDays: 8,
      category: "phase-4",
    },
    {
      id: "marketing-automation",
      title: "Marketing & Promotions",
      description: "Email campaigns, loyalty programs, and promotional codes",
      priority: "low",
      effort: "large",
      status: "not-started",
      dependencies: ["client-history", "payment-gateway"],
      estimatedDays: 6,
      category: "phase-4",
    },
    {
      id: "advanced-analytics",
      title: "Advanced Analytics Dashboard",
      description: "Business intelligence, predictive analytics, and custom reports",
      priority: "low",
      effort: "large",
      status: "not-started",
      dependencies: ["financial-reporting"],
      estimatedDays: 5,
      category: "phase-4",
    },
    {
      id: "third-party-integrations",
      title: "Third-party Integrations",
      description: "CRM integration, accounting software, and marketing tools",
      priority: "low",
      effort: "large",
      status: "not-started",
      dependencies: ["api-security"],
      estimatedDays: 7,
      category: "phase-4",
    },
    {
      id: "compliance-features",
      title: "Compliance & Security",
      description: "GDPR compliance, data encryption, and security auditing",
      priority: "medium",
      effort: "medium",
      status: "not-started",
      dependencies: ["api-security", "data-validation"],
      estimatedDays: 4,
      category: "phase-4",
    },
    {
      id: "multi-location",
      title: "Multi-location Management",
      description: "Advanced features for managing multiple business locations",
      priority: "low",
      effort: "large",
      status: "not-started",
      dependencies: ["staff-management", "inventory-management"],
      estimatedDays: 6,
      category: "phase-4",
    },
  ])

  const toggleItemStatus = (id: string) => {
    setRoadmapItems((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === "completed" ? "not-started" : "completed",
            }
          : item,
      ),
    )
  }

  const getPhaseItems = (phase: string) => roadmapItems.filter((item) => item.category === phase)

  const getPhaseProgress = (phase: string) => {
    const items = getPhaseItems(phase)
    const completed = items.filter((item) => item.status === "completed").length
    return items.length > 0 ? (completed / items.length) * 100 : 0
  }

  const getTotalProgress = () => {
    const completed = roadmapItems.filter((item) => item.status === "completed").length
    return roadmapItems.length > 0 ? (completed / roadmapItems.length) * 100 : 0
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
        return "outline"
    }
  }

  const getEffortBadge = (effort: string) => {
    switch (effort) {
      case "small":
        return { label: "1-2 days", color: "bg-green-100 text-green-800" }
      case "medium":
        return { label: "3-4 days", color: "bg-yellow-100 text-yellow-800" }
      case "large":
        return { label: "5+ days", color: "bg-red-100 text-red-800" }
      default:
        return { label: "Unknown", color: "bg-gray-100 text-gray-800" }
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "in-progress":
        return <Clock className="h-4 w-4 text-blue-600" />
      default:
        return <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
    }
  }

  const phases = [
    {
      id: "phase-1",
      title: "Phase 1: Core Stabilization",
      description: "Fix critical issues and establish solid foundation",
      timeline: "Weeks 1-2",
      icon: Shield,
      color: "text-red-600",
    },
    {
      id: "phase-2",
      title: "Phase 2: Enhanced Booking",
      description: "Complete booking system with advanced features",
      timeline: "Weeks 3-4",
      icon: Calendar,
      color: "text-blue-600",
    },
    {
      id: "phase-3",
      title: "Phase 3: Business Operations",
      description: "Staff management, payments, and reporting",
      timeline: "Weeks 5-7",
      icon: TrendingUp,
      color: "text-green-600",
    },
    {
      id: "phase-4",
      title: "Phase 4: Advanced Features",
      description: "Mobile app, analytics, and integrations",
      timeline: "Weeks 8-10",
      icon: Rocket,
      color: "text-purple-600",
    },
  ]

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Implementation Roadmap</h1>
          <p className="text-muted-foreground">Strategic development plan for the spa management system</p>
        </div>
        <Badge variant="outline" className="gap-2">
          <Target className="h-4 w-4" />
          {Math.round(getTotalProgress())}% Complete
        </Badge>
      </div>

      {/* Overall Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Overall Progress
          </CardTitle>
          <CardDescription>Track progress across all development phases</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={getTotalProgress()} className="h-3" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-red-600">{Math.round(getPhaseProgress("phase-1"))}%</div>
                <div className="text-sm text-muted-foreground">Phase 1</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">{Math.round(getPhaseProgress("phase-2"))}%</div>
                <div className="text-sm text-muted-foreground">Phase 2</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{Math.round(getPhaseProgress("phase-3"))}%</div>
                <div className="text-sm text-muted-foreground">Phase 3</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">{Math.round(getPhaseProgress("phase-4"))}%</div>
                <div className="text-sm text-muted-foreground">Phase 4</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Phase Tabs */}
      <Tabs defaultValue="phase-1" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          {phases.map((phase) => (
            <TabsTrigger key={phase.id} value={phase.id} className="flex items-center gap-1">
              <phase.icon className="h-4 w-4" />
              <span className="hidden sm:inline">Phase {phase.id.split("-")[1]}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {phases.map((phase) => (
          <TabsContent key={phase.id} value={phase.id} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className={`flex items-center gap-2 ${phase.color}`}>
                  <phase.icon className="h-6 w-6" />
                  {phase.title}
                </CardTitle>
                <CardDescription>
                  {phase.description} • {phase.timeline}
                </CardDescription>
                <div className="pt-2">
                  <Progress value={getPhaseProgress(phase.id)} className="h-2" />
                  <p className="text-sm text-muted-foreground mt-1">
                    {getPhaseItems(phase.id).filter((item) => item.status === "completed").length} of{" "}
                    {getPhaseItems(phase.id).length} items completed
                  </p>
                </div>
              </CardHeader>
            </Card>

            <div className="grid gap-4">
              {getPhaseItems(phase.id).map((item) => (
                <Card key={item.id} className={item.status === "completed" ? "bg-green-50 border-green-200" : ""}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={item.status === "completed"}
                          onCheckedChange={() => toggleItemStatus(item.id)}
                          className="mt-1"
                        />
                        <div className="space-y-1">
                          <CardTitle className="text-lg">{item.title}</CardTitle>
                          <CardDescription>{item.description}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(item.status)}
                        <Badge variant={getPriorityColor(item.priority)}>{item.priority}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{item.estimatedDays} days</span>
                        </div>
                        <div
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getEffortBadge(item.effort).color}`}
                        >
                          {getEffortBadge(item.effort).label}
                        </div>
                      </div>
                      {item.dependencies && item.dependencies.length > 0 && (
                        <div className="flex items-center gap-1">
                          <AlertTriangle className="h-4 w-4 text-yellow-600" />
                          <span className="text-xs text-muted-foreground">
                            Depends on {item.dependencies.length} item(s)
                          </span>
                        </div>
                      )}
                    </div>
                    {item.dependencies && item.dependencies.length > 0 && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Dependencies:</p>
                        <div className="flex flex-wrap gap-1">
                          {item.dependencies.map((depId) => {
                            const depItem = roadmapItems.find((i) => i.id === depId)
                            return (
                              <Badge key={depId} variant="outline" className="text-xs">
                                {depItem?.title || depId}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump to related tools and documentation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" asChild>
              <a href="/system-audit">
                <Shield className="h-4 w-4 mr-2" />
                Run System Audit
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/environment-setup">
                <Settings className="h-4 w-4 mr-2" />
                Environment Setup
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/system-status">
                <Database className="h-4 w-4 mr-2" />
                System Status
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/user-guide">
                <Users className="h-4 w-4 mr-2" />
                User Guide
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
