"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import {
  BookOpen,
  Users,
  MapPin,
  Calendar,
  Stethoscope,
  Building2,
  Settings,
  TestTube,
  Activity,
  Package,
  ShoppingBag,
  BarChart3,
  CheckCircle,
  ArrowRight,
  Play,
  Database,
  Monitor,
} from "lucide-react"

export default function UserGuidePage() {
  const quickStartSteps = [
    {
      title: "1. System Health Check",
      description: "First, verify all systems are working",
      action: "Go to System Overview",
      href: "/system-overview",
      icon: Monitor,
    },
    {
      title: "2. Test APIs",
      description: "Ensure all API endpoints are responding",
      action: "Run API Tests",
      href: "/test-all-apis",
      icon: TestTube,
    },
    {
      title: "3. Set Up Locations",
      description: "Add your spa locations and configure them",
      action: "Manage Locations",
      href: "/admin/locations",
      icon: MapPin,
    },
    {
      title: "4. Configure Rooms",
      description: "Set up treatment rooms and equipment",
      action: "Setup Rooms",
      href: "/admin/rooms",
      icon: Building2,
    },
    {
      title: "5. Add Treatments",
      description: "Create your treatment menu and services",
      action: "Add Treatments",
      href: "/treatments",
      icon: Stethoscope,
    },
    {
      title: "6. Create User Accounts",
      description: "Add staff members and assign roles",
      action: "Manage Users",
      href: "/users",
      icon: Users,
    },
  ]

  const moduleGuides = [
    {
      name: "User Management",
      description: "Manage staff accounts, roles, and permissions",
      features: ["Create staff accounts", "Assign roles", "Manage permissions", "Track activity"],
      href: "/users",
      icon: Users,
      color: "bg-blue-500",
    },
    {
      name: "Location Management",
      description: "Configure spa locations and their settings",
      features: ["Add locations", "Configure settings", "Manage staff assignments", "View statistics"],
      href: "/admin/locations",
      icon: MapPin,
      color: "bg-green-500",
    },
    {
      name: "Room Management",
      description: "Set up treatment rooms and equipment",
      features: ["Create rooms", "Assign equipment", "Set availability", "Track usage"],
      href: "/admin/rooms",
      icon: Building2,
      color: "bg-purple-500",
    },
    {
      name: "Treatment Services",
      description: "Manage your spa's treatment offerings",
      features: ["Add treatments", "Set pricing", "Manage categories", "Track popularity"],
      href: "/treatments",
      icon: Stethoscope,
      color: "bg-pink-500",
    },
    {
      name: "Appointment System",
      description: "Schedule and manage client appointments",
      features: ["Book appointments", "Manage calendar", "Send reminders", "Track history"],
      href: "/appointments",
      icon: Calendar,
      color: "bg-orange-500",
    },
    {
      name: "Client Management",
      description: "Maintain client profiles and preferences",
      features: ["Client profiles", "Treatment history", "Preferences", "Membership tracking"],
      href: "/clients",
      icon: Users,
      color: "bg-teal-500",
    },
    {
      name: "Package Management",
      description: "Create and manage treatment packages",
      features: ["Create packages", "Set pricing", "Track usage", "Manage renewals"],
      href: "/packages",
      icon: Package,
      color: "bg-indigo-500",
    },
    {
      name: "Product Management",
      description: "Manage spa products and inventory",
      features: ["Add products", "Track inventory", "Manage categories", "Monitor sales"],
      href: "/admin/products",
      icon: ShoppingBag,
      color: "bg-red-500",
    },
  ]

  const troubleshootingSteps = [
    {
      issue: "API Not Responding",
      solution: "Check System Overview for API health status",
      action: "View System Status",
      href: "/system-overview",
    },
    {
      issue: "Database Connection Issues",
      solution: "Run API tests to identify specific problems",
      action: "Test APIs",
      href: "/test-all-apis",
    },
    {
      issue: "Room Booking Conflicts",
      solution: "Check room availability and booking rules",
      action: "Manage Room Bookings",
      href: "/admin/room-bookings",
    },
    {
      issue: "User Access Problems",
      solution: "Verify user roles and permissions",
      action: "Check User Settings",
      href: "/users",
    },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">User Guide</h1>
            <p className="text-muted-foreground">Complete guide to operating your spa management system</p>
          </div>
          <Badge variant="outline" className="text-sm">
            <BookOpen className="mr-1 h-3 w-3" />
            Documentation
          </Badge>
        </div>

        {/* Quick Start Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-5 w-5 text-green-500" />
              Quick Start Guide
            </CardTitle>
            <CardDescription>Follow these steps to get your spa management system up and running</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {quickStartSteps.map((step, index) => {
                const IconComponent = step.icon
                return (
                  <Card key={index} className="relative">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <IconComponent className="h-5 w-5 text-blue-500" />
                        <Badge variant="outline" className="text-xs">
                          Step {index + 1}
                        </Badge>
                      </div>
                      <CardTitle className="text-base">{step.title}</CardTitle>
                      <CardDescription className="text-sm">{step.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button asChild size="sm" className="w-full">
                        <a href={step.href}>
                          {step.action}
                          <ArrowRight className="ml-2 h-3 w-3" />
                        </a>
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs defaultValue="modules" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="modules">System Modules</TabsTrigger>
            <TabsTrigger value="operations">Daily Operations</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
            <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
          </TabsList>

          {/* System Modules */}
          <TabsContent value="modules" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>System Modules Overview</CardTitle>
                <CardDescription>Learn how to use each module of your spa management system</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {moduleGuides.map((module) => {
                    const IconComponent = module.icon
                    return (
                      <Card key={module.name} className="relative overflow-hidden">
                        <div className={`absolute top-0 left-0 w-1 h-full ${module.color}`} />
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${module.color} bg-opacity-10`}>
                              <IconComponent className="h-5 w-5" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{module.name}</CardTitle>
                              <CardDescription className="text-sm">{module.description}</CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="space-y-1">
                            <p className="text-sm font-medium">Key Features:</p>
                            <ul className="text-sm text-muted-foreground space-y-1">
                              {module.features.map((feature, index) => (
                                <li key={index} className="flex items-center gap-2">
                                  <CheckCircle className="h-3 w-3 text-green-500" />
                                  {feature}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <Button asChild size="sm" variant="outline" className="w-full bg-transparent">
                            <a href={module.href}>
                              Open {module.name}
                              <ArrowRight className="ml-2 h-3 w-3" />
                            </a>
                          </Button>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Daily Operations */}
          <TabsContent value="operations" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Morning Routine</CardTitle>
                  <CardDescription>Start your day with these essential checks</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Check system health status</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Review today's appointments</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Check room availability</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Verify staff schedules</span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="w-full">
                    <a href="/dashboard">Go to Dashboard</a>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Booking Management</CardTitle>
                  <CardDescription>Handle appointments and room bookings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-blue-500" />
                      <span className="text-sm">Schedule new appointments</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-purple-500" />
                      <span className="text-sm">Manage room reservations</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Update client information</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Process package bookings</span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="w-full">
                    <a href="/appointments">Manage Appointments</a>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Client Services</CardTitle>
                  <CardDescription>Provide excellent client experience</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-teal-500" />
                      <span className="text-sm">Register new clients</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4 text-pink-500" />
                      <span className="text-sm">Update treatment preferences</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-indigo-500" />
                      <span className="text-sm">Manage package sessions</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-red-500" />
                      <span className="text-sm">Track client history</span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="w-full">
                    <a href="/clients">Manage Clients</a>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>End of Day</CardTitle>
                  <CardDescription>Complete your daily closing procedures</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-blue-500" />
                      <span className="text-sm">Review daily reports</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Update inventory levels</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-purple-500" />
                      <span className="text-sm">Prepare tomorrow's schedule</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Database className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Backup important data</span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="w-full">
                    <a href="/reports">View Reports</a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Maintenance */}
          <TabsContent value="maintenance" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>System Monitoring</CardTitle>
                  <CardDescription>Keep your system running smoothly</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-green-500" />
                        <span className="text-sm font-medium">System Health</span>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <a href="/system-overview">Check Status</a>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <TestTube className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium">API Testing</span>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <a href="/test-all-apis">Run Tests</a>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 text-purple-500" />
                        <span className="text-sm font-medium">Database Health</span>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <a href="/admin/management">Manage DB</a>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Regular Maintenance Tasks</CardTitle>
                  <CardDescription>Recommended maintenance schedule</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-sm mb-2">Daily</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Check system health status</li>
                        <li>• Review error logs</li>
                        <li>• Verify backup completion</li>
                      </ul>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium text-sm mb-2">Weekly</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Run comprehensive API tests</li>
                        <li>• Clean up old data</li>
                        <li>• Update user permissions</li>
                      </ul>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium text-sm mb-2">Monthly</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Review system performance</li>
                        <li>• Update treatment pricing</li>
                        <li>• Audit user accounts</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Troubleshooting */}
          <TabsContent value="troubleshooting" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Common Issues & Solutions</CardTitle>
                <CardDescription>Quick fixes for common problems</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {troubleshootingSteps.map((item, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <h4 className="font-medium text-red-600">Problem: {item.issue}</h4>
                          <p className="text-sm text-muted-foreground">Solution: {item.solution}</p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <a href={item.href}>{item.action}</a>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Emergency Procedures</CardTitle>
                <CardDescription>What to do when things go wrong</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="border-l-4 border-red-500 pl-4">
                    <h4 className="font-medium text-red-600">System Down</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      1. Check System Overview for status
                      <br />
                      2. Run API tests to identify issues
                      <br />
                      3. Contact system administrator
                      <br />
                      4. Switch to manual operations if needed
                    </p>
                  </div>

                  <div className="border-l-4 border-yellow-500 pl-4">
                    <h4 className="font-medium text-yellow-600">Data Loss</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      1. Stop all data entry immediately
                      <br />
                      2. Check recent backups
                      <br />
                      3. Document what was lost
                      <br />
                      4. Restore from latest backup
                    </p>
                  </div>

                  <div className="border-l-4 border-blue-500 pl-4">
                    <h4 className="font-medium text-blue-600">Performance Issues</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      1. Check system resource usage
                      <br />
                      2. Clear browser cache
                      <br />
                      3. Restart browser/application
                      <br />
                      4. Contact technical support
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Quick Access Panel */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
            <CardDescription>Frequently used functions and emergency tools</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-4">
              <Button asChild variant="outline" className="h-auto p-4 bg-transparent">
                <a href="/system-overview" className="flex flex-col items-center gap-2">
                  <Monitor className="h-5 w-5" />
                  <span className="text-sm">System Status</span>
                </a>
              </Button>

              <Button asChild variant="outline" className="h-auto p-4 bg-transparent">
                <a href="/test-all-apis" className="flex flex-col items-center gap-2">
                  <TestTube className="h-5 w-5" />
                  <span className="text-sm">Test APIs</span>
                </a>
              </Button>

              <Button asChild variant="outline" className="h-auto p-4 bg-transparent">
                <a href="/appointments" className="flex flex-col items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  <span className="text-sm">Appointments</span>
                </a>
              </Button>

              <Button asChild variant="outline" className="h-auto p-4 bg-transparent">
                <a href="/settings" className="flex flex-col items-center gap-2">
                  <Settings className="h-5 w-5" />
                  <span className="text-sm">Settings</span>
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
