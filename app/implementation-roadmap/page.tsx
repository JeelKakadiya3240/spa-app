"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CheckCircle,
  Clock,
  AlertTriangle,
  Target,
  Calendar,
  Users,
  Shield,
  Zap,
  Database,
  Settings,
  Smartphone,
  TrendingUp,
  DollarSign,
  FileText,
  Bell,
  BarChart3,
  Plug,
  Award,
} from "lucide-react"
import type { JSX } from "react/jsx-runtime" // Import JSX to fix the undeclared variable error

interface RoadmapItem {
  id: string
  title: string
  description: string
  priority: "critical" | "high" | "medium" | "low"
  effort: "small" | "medium" | "large"
  dependencies?: string[]
  completed: boolean
  category: string
  estimatedHours: number
  businessValue: "high" | "medium" | "low"
}

interface Phase {
  id: string
  name: string
  description: string
  duration: string
  items: RoadmapItem[]
  color: string
}

export default function ImplementationRoadmapPage() {
  const [phases, setPhases] = useState<Phase[]>([
    {
      id: "phase1",
      name: "Core Stabilization",
      description: "Fix critical issues and establish solid foundation",
      duration: "Weeks 1-2",
      color: "bg-red-100 border-red-200",
      items: [
        {
          id: "env-setup",
          title: "Environment Variables Setup",
          description: "Configure all required Supabase environment variables",
          priority: "critical",
          effort: "small",
          completed: false,
          category: "Infrastructure",
          estimatedHours: 2,
          businessValue: "high",
        },
        {
          id: "api-security",
          title: "API Security Implementation",
          description: "Add authentication middleware and role-based access control",
          priority: "critical",
          effort: "large",
          completed: false,
          category: "Security",
          estimatedHours: 16,
          businessValue: "high",
        },
        {
          id: "data-validation",
          title: "Input Validation & Sanitization",
          description: "Implement comprehensive data validation across all endpoints",
          priority: "high",
          effort: "medium",
          completed: false,
          category: "Security",
          estimatedHours: 12,
          businessValue: "high",
        },
        {
          id: "error-handling",
          title: "Error Handling Standardization",
          description: "Implement consistent error handling and user feedback",
          priority: "high",
          effort: "medium",
          completed: false,
          category: "Infrastructure",
          estimatedHours: 8,
          businessValue: "medium",
        },
        {
          id: "database-optimization",
          title: "Database Query Optimization",
          description: "Optimize slow queries and add proper indexing",
          priority: "high",
          effort: "medium",
          completed: false,
          category: "Performance",
          estimatedHours: 10,
          businessValue: "medium",
        },
        {
          id: "availability-api-fix",
          title: "Fix Room Availability API",
          description: "Resolve HTTP 400 errors in availability checking endpoint",
          priority: "critical",
          effort: "medium",
          completed: false,
          category: "Booking System",
          estimatedHours: 6,
          businessValue: "high",
        },
      ],
    },
    {
      id: "phase2",
      name: "Enhanced Booking System",
      description: "Complete and enhance the booking workflow",
      duration: "Weeks 3-4",
      color: "bg-blue-100 border-blue-200",
      items: [
        {
          id: "appointment-workflow",
          title: "Complete Appointment Workflow",
          description: "End-to-end appointment booking with confirmations",
          priority: "high",
          effort: "large",
          dependencies: ["availability-api-fix"],
          completed: false,
          category: "Booking System",
          estimatedHours: 20,
          businessValue: "high",
        },
        {
          id: "recurring-appointments",
          title: "Recurring Appointments",
          description: "Allow clients to book recurring treatment sessions",
          priority: "medium",
          effort: "large",
          dependencies: ["appointment-workflow"],
          completed: false,
          category: "Booking System",
          estimatedHours: 16,
          businessValue: "medium",
        },
        {
          id: "waitlist-system",
          title: "Waitlist Management",
          description: "Automatic waitlist for fully booked time slots",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Booking System",
          estimatedHours: 12,
          businessValue: "medium",
        },
        {
          id: "group-appointments",
          title: "Group Appointments",
          description: "Support for couple/group treatment bookings",
          priority: "low",
          effort: "large",
          completed: false,
          category: "Booking System",
          estimatedHours: 18,
          businessValue: "low",
        },
        {
          id: "automated-reminders",
          title: "Automated Reminders",
          description: "Email/SMS reminders for upcoming appointments",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Communication",
          estimatedHours: 14,
          businessValue: "high",
        },
        {
          id: "cancellation-policy",
          title: "Cancellation & Rescheduling",
          description: "Flexible cancellation and rescheduling policies",
          priority: "high",
          effort: "medium",
          completed: false,
          category: "Booking System",
          estimatedHours: 10,
          businessValue: "high",
        },
      ],
    },
    {
      id: "phase3",
      name: "Business Operations",
      description: "Core business management features",
      duration: "Weeks 5-7",
      color: "bg-green-100 border-green-200",
      items: [
        {
          id: "staff-management",
          title: "Staff Management System",
          description: "Complete staff scheduling and availability management",
          priority: "high",
          effort: "large",
          completed: false,
          category: "Staff Management",
          estimatedHours: 24,
          businessValue: "high",
        },
        {
          id: "client-history",
          title: "Client History & Preferences",
          description: "Detailed client profiles with treatment history",
          priority: "high",
          effort: "medium",
          completed: false,
          category: "Client Management",
          estimatedHours: 16,
          businessValue: "high",
        },
        {
          id: "payment-gateway",
          title: "Payment Gateway Integration",
          description: "Stripe/PayPal integration for online payments",
          priority: "high",
          effort: "large",
          completed: false,
          category: "Payments",
          estimatedHours: 20,
          businessValue: "high",
        },
        {
          id: "inventory-management",
          title: "Advanced Inventory Management",
          description: "Product tracking, low stock alerts, supplier management",
          priority: "medium",
          effort: "large",
          completed: false,
          category: "Inventory",
          estimatedHours: 18,
          businessValue: "medium",
        },
        {
          id: "financial-reporting",
          title: "Financial Reporting",
          description: "Revenue reports, expense tracking, profit analysis",
          priority: "medium",
          effort: "large",
          completed: false,
          category: "Reporting",
          estimatedHours: 22,
          businessValue: "high",
        },
        {
          id: "package-completion",
          title: "Complete Package System",
          description: "Finish treatment packages and client package tracking",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Packages",
          estimatedHours: 14,
          businessValue: "medium",
        },
      ],
    },
    {
      id: "phase4",
      name: "Advanced Features",
      description: "Advanced functionality and optimization",
      duration: "Weeks 8-10",
      color: "bg-purple-100 border-purple-200",
      items: [
        {
          id: "mobile-optimization",
          title: "Mobile App Development",
          description: "React Native mobile app for clients and staff",
          priority: "medium",
          effort: "large",
          completed: false,
          category: "Mobile",
          estimatedHours: 40,
          businessValue: "high",
        },
        {
          id: "marketing-promotions",
          title: "Marketing & Promotions",
          description: "Discount codes, loyalty programs, referral system",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Marketing",
          estimatedHours: 16,
          businessValue: "medium",
        },
        {
          id: "advanced-analytics",
          title: "Advanced Analytics Dashboard",
          description: "Business intelligence, predictive analytics, KPI tracking",
          priority: "low",
          effort: "large",
          completed: false,
          category: "Analytics",
          estimatedHours: 28,
          businessValue: "medium",
        },
        {
          id: "third-party-integrations",
          title: "Third-party Integrations",
          description: "Calendar sync, accounting software, marketing tools",
          priority: "low",
          effort: "large",
          completed: false,
          category: "Integrations",
          estimatedHours: 24,
          businessValue: "low",
        },
        {
          id: "compliance-features",
          title: "Compliance & GDPR",
          description: "Data privacy, consent management, audit trails",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Compliance",
          estimatedHours: 18,
          businessValue: "high",
        },
        {
          id: "performance-optimization",
          title: "Performance Optimization",
          description: "Caching, CDN, database optimization, monitoring",
          priority: "medium",
          effort: "medium",
          completed: false,
          category: "Performance",
          estimatedHours: 16,
          businessValue: "medium",
        },
      ],
    },
  ])

  const toggleItemCompletion = (phaseId: string, itemId: string) => {
    setPhases((prev) =>
      prev.map((phase) =>
        phase.id === phaseId
          ? {
              ...phase,
              items: phase.items.map((item) => (item.id === itemId ? { ...item, completed: !item.completed } : item)),
            }
          : phase,
      ),
    )
  }

  const getPhaseProgress = (phase: Phase) => {
    const completedItems = phase.items.filter((item) => item.completed).length
    return (completedItems / phase.items.length) * 100
  }

  const getTotalProgress = () => {
    const allItems = phases.flatMap((phase) => phase.items)
    const completedItems = allItems.filter((item) => item.completed).length
    return (completedItems / allItems.length) * 100
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "critical":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      case "high":
        return <Target className="h-4 w-4 text-orange-600" />
      case "medium":
        return <Clock className="h-4 w-4 text-yellow-600" />
      case "low":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      default:
        return null
    }
  }

  const getCategoryIcon = (category: string) => {
    const iconMap: Record<string, JSX.Element> = {
      Infrastructure: <Database className="h-4 w-4" />,
      Security: <Shield className="h-4 w-4" />,
      Performance: <Zap className="h-4 w-4" />,
      "Booking System": <Calendar className="h-4 w-4" />,
      Communication: <Bell className="h-4 w-4" />,
      "Staff Management": <Users className="h-4 w-4" />,
      "Client Management": <Users className="h-4 w-4" />,
      Payments: <DollarSign className="h-4 w-4" />,
      Inventory: <FileText className="h-4 w-4" />,
      Reporting: <BarChart3 className="h-4 w-4" />,
      Packages: <Settings className="h-4 w-4" />,
      Mobile: <Smartphone className="h-4 w-4" />,
      Marketing: <TrendingUp className="h-4 w-4" />,
      Analytics: <BarChart3 className="h-4 w-4" />,
      Integrations: <Plug className="h-4 w-4" />,
      Compliance: <Award className="h-4 w-4" />,
    }
    return iconMap[category] || <Settings className="h-4 w-4" />
  }

  const totalEstimatedHours = phases.reduce((total, phase) => {
    return total + phase.items.reduce((phaseTotal, item) => phaseTotal + item.estimatedHours, 0)
  }, 0)

  const completedHours = phases.reduce((total, phase) => {
    return (
      total +
      phase.items.filter((item) => item.completed).reduce((phaseTotal, item) => phaseTotal + item.estimatedHours, 0)
    )
  }, 0)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Implementation Roadmap</h1>
          <p className="text-muted-foreground">Strategic development plan for the spa management system</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">{Math.round(getTotalProgress())}%</div>
          <div className="text-sm text-muted-foreground">Overall Progress</div>
        </div>
      </div>

      {/* Overall Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Project Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={getTotalProgress()} className="h-3" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold">{phases.length}</div>
                <div className="text-sm text-muted-foreground">Phases</div>
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {phases.reduce((total, phase) => total + phase.items.length, 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Items</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{totalEstimatedHours}h</div>
                <div className="text-sm text-muted-foreground">Estimated Hours</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{completedHours}h</div>
                <div className="text-sm text-muted-foreground">Completed Hours</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Phase Tabs */}
      <Tabs defaultValue="phase1" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          {phases.map((phase) => (
            <TabsTrigger key={phase.id} value={phase.id} className="flex flex-col gap-1">
              <span className="font-medium">{phase.name}</span>
              <span className="text-xs text-muted-foreground">{Math.round(getPhaseProgress(phase))}%</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {phases.map((phase) => (
          <TabsContent key={phase.id} value={phase.id} className="space-y-4">
            <Card className={phase.color}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{phase.name}</span>
                  <Badge variant="outline">{phase.duration}</Badge>
                </CardTitle>
                <CardDescription>{phase.description}</CardDescription>
                <Progress value={getPhaseProgress(phase)} className="h-2" />
              </CardHeader>
            </Card>

            <div className="grid gap-4">
              {phase.items.map((item) => (
                <Card key={item.id} className={item.completed ? "bg-green-50 border-green-200" : ""}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={item.completed}
                          onCheckedChange={() => toggleItemCompletion(phase.id, item.id)}
                          className="mt-1"
                        />
                        <div className="space-y-2">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {item.title}
                            {item.completed && <CheckCircle className="h-4 w-4 text-green-600" />}
                          </CardTitle>
                          <CardDescription>{item.description}</CardDescription>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                          {getPriorityIcon(item.priority)}
                          <Badge
                            variant={
                              item.priority === "critical"
                                ? "destructive"
                                : item.priority === "high"
                                  ? "default"
                                  : "secondary"
                            }
                          >
                            {item.priority}
                          </Badge>
                        </div>
                        <Badge variant="outline" className="flex items-center gap-1">
                          {getCategoryIcon(item.category)}
                          {item.category}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <span>Effort: {item.effort}</span>
                        <span>Est. {item.estimatedHours}h</span>
                        <span>Value: {item.businessValue}</span>
                      </div>
                      {item.dependencies && (
                        <span className="text-xs">
                          Depends on: {item.dependencies.length} item{item.dependencies.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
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
          <CardTitle>Next Steps</CardTitle>
          <CardDescription>Recommended immediate actions based on current progress</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span>
                <strong>Critical:</strong> Set up environment variables to fix database connectivity
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Target className="h-4 w-4 text-orange-600" />
              <span>
                <strong>High Priority:</strong> Fix room availability API (HTTP 400 error)
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-blue-600" />
              <span>
                <strong>Security:</strong> Implement API authentication before production
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
