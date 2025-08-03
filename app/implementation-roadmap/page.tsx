"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CheckCircle,
  Circle,
  Clock,
  AlertTriangle,
  Users,
  Calendar,
  CreditCard,
  Shield,
  TrendingUp,
  Settings,
  Smartphone,
  Globe,
  Zap,
  Target,
  Flag,
} from "lucide-react"

interface RoadmapItem {
  id: string
  phase: "phase1" | "phase2" | "phase3" | "phase4"
  category: string
  title: string
  description: string
  priority: "critical" | "high" | "medium" | "low"
  effort: "small" | "medium" | "large" | "xl"
  dependencies: string[]
  status: "not-started" | "in-progress" | "completed" | "blocked"
  estimatedDays: number
  businessValue: "high" | "medium" | "low"
  technicalComplexity: "low" | "medium" | "high"
}

export default function ImplementationRoadmapPage() {
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItem[]>([
    // PHASE 1: Core System Stabilization (Weeks 1-2)
    {
      id: "audit-fixes",
      phase: "phase1",
      category: "infrastructure",
      title: "Fix Critical Audit Issues",
      description: "Address all critical and high-priority issues found in system audit",
      priority: "critical",
      effort: "medium",
      dependencies: [],
      status: "not-started",
      estimatedDays: 3,
      businessValue: "high",
      technicalComplexity: "medium",
    },
    {
      id: "api-security",
      phase: "phase1",
      category: "security",
      title: "Implement API Security",
      description: "Add authentication middleware, rate limiting, and input validation",
      priority: "critical",
      effort: "medium",
      dependencies: ["audit-fixes"],
      status: "not-started",
      estimatedDays: 4,
      businessValue: "high",
      technicalComplexity: "high",
    },
    {
      id: "data-validation",
      phase: "phase1",
      category: "security",
      title: "Comprehensive Data Validation",
      description: "Implement input validation and sanitization across all APIs",
      priority: "high",
      effort: "medium",
      dependencies: ["api-security"],
      status: "not-started",
      estimatedDays: 3,
      businessValue: "high",
      technicalComplexity: "medium",
    },
    {
      id: "error-handling",
      phase: "phase1",
      category: "infrastructure",
      title: "Improve Error Handling",
      description: "Add comprehensive error handling and user-friendly error messages",
      priority: "high",
      effort: "small",
      dependencies: [],
      status: "not-started",
      estimatedDays: 2,
      businessValue: "medium",
      technicalComplexity: "low",
    },
    {
      id: "performance-optimization",
      phase: "phase1",
      category: "performance",
      title: "Basic Performance Optimization",
      description: "Optimize database queries and add basic caching",
      priority: "high",
      effort: "medium",
      dependencies: ["audit-fixes"],
      status: "not-started",
      estimatedDays: 3,
      businessValue: "medium",
      technicalComplexity: "medium",
    },

    // PHASE 2: Enhanced Booking System (Weeks 3-4)
    {
      id: "appointment-workflow",
      phase: "phase2",
      category: "booking",
      title: "Complete Appointment Workflow",
      description: "Implement appointment status progression, modifications, and cancellations",
      priority: "high",
      effort: "large",
      dependencies: ["api-security"],
      status: "not-started",
      estimatedDays: 5,
      businessValue: "high",
      technicalComplexity: "medium",
    },
    {
      id: "recurring-appointments",
      phase: "phase2",
      category: "booking",
      title: "Recurring Appointments",
      description: "Add support for recurring and series bookings",
      priority: "medium",
      effort: "large",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 4,
      businessValue: "medium",
      technicalComplexity: "high",
    },
    {
      id: "waitlist-system",
      phase: "phase2",
      category: "booking",
      title: "Waitlist Management",
      description: "Implement waitlist when appointments are full",
      priority: "medium",
      effort: "medium",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 3,
      businessValue: "medium",
      technicalComplexity: "medium",
    },
    {
      id: "group-appointments",
      phase: "phase2",
      category: "booking",
      title: "Group Appointments",
      description: "Support multiple clients in one appointment",
      priority: "low",
      effort: "large",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 4,
      businessValue: "low",
      technicalComplexity: "high",
    },
    {
      id: "appointment-reminders",
      phase: "phase2",
      category: "communication",
      title: "Automated Reminders",
      description: "Email and SMS appointment reminders",
      priority: "high",
      effort: "medium",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 3,
      businessValue: "high",
      technicalComplexity: "medium",
    },

    // PHASE 3: Business Operations (Weeks 5-7)
    {
      id: "staff-management",
      phase: "phase3",
      category: "operations",
      title: "Staff Management System",
      description: "Staff scheduling, availability, and performance tracking",
      priority: "high",
      effort: "xl",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 7,
      businessValue: "high",
      technicalComplexity: "high",
    },
    {
      id: "client-history",
      phase: "phase3",
      category: "client-management",
      title: "Client History & Preferences",
      description: "Comprehensive client profiles with history and preferences",
      priority: "high",
      effort: "medium",
      dependencies: ["appointment-workflow"],
      status: "not-started",
      estimatedDays: 4,
      businessValue: "high",
      technicalComplexity: "medium",
    },
    {
      id: "payment-processing",
      phase: "phase3",
      category: "financial",
      title: "Payment Gateway Integration",
      description: "Integrate with Stripe/Square for payment processing",
      priority: "high",
      effort: "large",
      dependencies: ["api-security"],
      status: "not-started",
      estimatedDays: 5,
      businessValue: "high",
      technicalComplexity: "high",
    },
    {
      id: "inventory-management",
      phase: "phase3",
      category: "operations",
      title: "Advanced Inventory Management",
      description: "Low stock alerts, supplier management, expiration tracking",
      priority: "medium",
      effort: "large",
      dependencies: [],
      status: "not-started",
      estimatedDays: 5,
      businessValue: "medium",
      technicalComplexity: "medium",
    },
    {
      id: "financial-reporting",
      phase: "phase3",
      category: "reporting",
      title: "Financial Reporting",
      description: "Revenue reports, payment tracking, and financial analytics",
      priority: "medium",
      effort: "medium",
      dependencies: ["payment-processing"],
      status: "not-started",
      estimatedDays: 4,
      businessValue: "medium",
      technicalComplexity: "medium",
    },

    // PHASE 4: Advanced Features (Weeks 8-10)
    {
      id: "mobile-optimization",
      phase: "phase4",
      category: "user-experience",
      title: "Mobile Optimization",
      description: "PWA features and mobile-first responsive design",
      priority: "medium",
      effort: "large",
      dependencies: ["client-history"],
      status: "not-started",
      estimatedDays: 5,
      businessValue: "high",
      technicalComplexity: "medium",
    },
    {
      id: "marketing-tools",
      phase: "phase4",
      category: "marketing",
      title: "Marketing & Promotions",
      description: "Email campaigns, loyalty programs, and promotional tools",
      priority: "medium",
      effort: "xl",
      dependencies: ["client-history", "payment-processing"],
      status: "not-started",
      estimatedDays: 8,
      businessValue: "medium",
      technicalComplexity: "medium",
    },
    {
      id: "advanced-analytics",
      phase: "phase4",
      category: "analytics",
      title: "Advanced Analytics",
      description: "Business intelligence, forecasting, and custom reports",
      priority: "low",
      effort: "xl",
      dependencies: ["financial-reporting"],
      status: "not-started",
      estimatedDays: 7,
      businessValue: "medium",
      technicalComplexity: "high",
    },
    {
      id: "third-party-integrations",
      phase: "phase4",
      category: "integrations",
      title: "Third-Party Integrations",
      description: "QuickBooks, Mailchimp, social media integrations",
      priority: "low",
      effort: "large",
      dependencies: ["payment-processing", "marketing-tools"],
      status: "not-started",
      estimatedDays: 6,
      businessValue: "low",
      technicalComplexity: "high",
    },
    {
      id: "compliance-features",
      phase: "phase4",
      category: "compliance",
      title: "Compliance & Security",
      description: "HIPAA compliance, GDPR features, advanced security",
      priority: "medium",
      effort: "large",
      dependencies: ["api-security", "data-validation"],
      status: "not-started",
      estimatedDays: 6,
      businessValue: "medium",
      technicalComplexity: "high",
    },
  ])

  const [selectedPhase, setSelectedPhase] = useState<string>("all")

  const toggleItemStatus = (itemId: string) => {
    setRoadmapItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status: item.status === "completed" ? "not-started" : "completed",
            }
          : item,
      ),
    )
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "in-progress":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "blocked":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "booking":
        return <Calendar className="h-4 w-4" />
      case "security":
        return <Shield className="h-4 w-4" />
      case "operations":
        return <Settings className="h-4 w-4" />
      case "financial":
        return <CreditCard className="h-4 w-4" />
      case "client-management":
        return <Users className="h-4 w-4" />
      case "user-experience":
        return <Smartphone className="h-4 w-4" />
      case "marketing":
        return <TrendingUp className="h-4 w-4" />
      case "analytics":
        return <TrendingUp className="h-4 w-4" />
      case "integrations":
        return <Globe className="h-4 w-4" />
      case "performance":
        return <Zap className="h-4 w-4" />
      default:
        return <Target className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "low":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getEffortColor = (effort: string) => {
    switch (effort) {
      case "small":
        return "bg-green-100 text-green-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "large":
        return "bg-orange-100 text-orange-800"
      case "xl":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const phases = [
    { id: "phase1", name: "Phase 1: Stabilization", weeks: "Weeks 1-2" },
    { id: "phase2", name: "Phase 2: Enhanced Booking", weeks: "Weeks 3-4" },
    { id: "phase3", name: "Phase 3: Business Operations", weeks: "Weeks 5-7" },
    { id: "phase4", name: "Phase 4: Advanced Features", weeks: "Weeks 8-10" },
  ]

  const filteredItems =
    selectedPhase === "all" ? roadmapItems : roadmapItems.filter((item) => item.phase === selectedPhase)

  const getPhaseStats = (phaseId: string) => {
    const phaseItems = roadmapItems.filter((item) => item.phase === phaseId)
    const completed = phaseItems.filter((item) => item.status === "completed").length
    const total = phaseItems.length
    const totalDays = phaseItems.reduce((sum, item) => sum + item.estimatedDays, 0)

    return { completed, total, progress: total > 0 ? (completed / total) * 100 : 0, totalDays }
  }

  const overallStats = {
    total: roadmapItems.length,
    completed: roadmapItems.filter((item) => item.status === "completed").length,
    inProgress: roadmapItems.filter((item) => item.status === "in-progress").length,
    totalDays: roadmapItems.reduce((sum, item) => sum + item.estimatedDays, 0),
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Implementation Roadmap</h1>
          <p className="text-muted-foreground">Strategic plan for completing the spa management system</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold">
            {overallStats.completed}/{overallStats.total}
          </div>
          <div className="text-sm text-muted-foreground">{overallStats.totalDays} total days estimated</div>
        </div>
      </div>

      {/* Phase Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {phases.map((phase) => {
          const stats = getPhaseStats(phase.id)
          return (
            <Card
              key={phase.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedPhase(phase.id)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Flag className="h-4 w-4" />
                  {phase.name}
                </CardTitle>
                <CardDescription className="text-xs">{phase.weeks}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>
                      {stats.completed}/{stats.total} items
                    </span>
                    <span>{Math.round(stats.progress)}%</span>
                  </div>
                  <Progress value={stats.progress} className="h-2" />
                  <div className="text-xs text-muted-foreground">{stats.totalDays} days estimated</div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Tabs value={selectedPhase} onValueChange={setSelectedPhase}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All Items</TabsTrigger>
          {phases.map((phase) => (
            <TabsTrigger key={phase.id} value={phase.id}>
              {phase.name.split(":")[0]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedPhase} className="space-y-4">
          <div className="grid gap-4">
            {filteredItems.map((item) => (
              <Card
                key={item.id}
                className={`${
                  item.status === "completed"
                    ? "bg-green-50 border-green-200"
                    : item.status === "in-progress"
                      ? "bg-blue-50 border-blue-200"
                      : item.status === "blocked"
                        ? "bg-red-50 border-red-200"
                        : ""
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={item.status === "completed"}
                        onCheckedChange={() => toggleItemStatus(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2 text-lg">
                          {getCategoryIcon(item.category)}
                          {item.title}
                        </CardTitle>
                        <CardDescription className="mt-1">{item.description}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(item.status)}
                      <Badge className={getPriorityColor(item.priority)}>{item.priority}</Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="font-medium text-muted-foreground">Effort</div>
                      <Badge variant="outline" className={getEffortColor(item.effort)}>
                        {item.effort}
                      </Badge>
                    </div>
                    <div>
                      <div className="font-medium text-muted-foreground">Duration</div>
                      <div>{item.estimatedDays} days</div>
                    </div>
                    <div>
                      <div className="font-medium text-muted-foreground">Business Value</div>
                      <Badge variant="outline">{item.businessValue}</Badge>
                    </div>
                    <div>
                      <div className="font-medium text-muted-foreground">Complexity</div>
                      <Badge variant="outline">{item.technicalComplexity}</Badge>
                    </div>
                  </div>

                  {item.dependencies.length > 0 && (
                    <div className="mt-4">
                      <div className="font-medium text-muted-foreground text-sm mb-2">Dependencies:</div>
                      <div className="flex flex-wrap gap-2">
                        {item.dependencies.map((depId) => {
                          const dep = roadmapItems.find((i) => i.id === depId)
                          return dep ? (
                            <Badge key={depId} variant="outline" className="text-xs">
                              {dep.title}
                            </Badge>
                          ) : null
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
