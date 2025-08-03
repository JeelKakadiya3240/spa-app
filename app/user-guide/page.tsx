"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import {
  BookOpen,
  Users,
  MapPin,
  Building2,
  Stethoscope,
  Calendar,
  Package,
  ShoppingCart,
  Settings,
  CheckCircle,
  AlertTriangle,
  Clock,
  Play,
  Monitor,
  Database,
  Activity,
  HelpCircle,
  Zap,
  Shield,
  BarChart3,
  Phone,
  Mail,
  ExternalLink,
} from "lucide-react"

export default function UserGuidePage() {
  const [activeSection, setActiveSection] = useState("overview")

  const quickStartSteps = [
    {
      step: 1,
      title: "System Health Check",
      description: "Verify all systems are operational",
      action: "Go to System Overview",
      link: "/system-overview",
      icon: <Monitor className="h-5 w-5" />,
      status: "required",
    },
    {
      step: 2,
      title: "Test APIs",
      description: "Ensure all endpoints are responding",
      action: "Run API Tests",
      link: "/test-all-apis",
      icon: <Database className="h-5 w-5" />,
      status: "required",
    },
    {
      step: 3,
      title: "Set Up Locations",
      description: "Add and configure your spa locations",
      action: "Manage Locations",
      link: "/admin/locations",
      icon: <MapPin className="h-5 w-5" />,
      status: "required",
    },
    {
      step: 4,
      title: "Configure Rooms",
      description: "Set up treatment rooms and equipment",
      action: "Manage Rooms",
      link: "/admin/rooms",
      icon: <Building2 className="h-5 w-5" />,
      status: "required",
    },
    {
      step: 5,
      title: "Add Treatments",
      description: "Create your service menu",
      action: "Manage Treatments",
      link: "/treatments",
      icon: <Stethoscope className="h-5 w-5" />,
      status: "required",
    },
    {
      step: 6,
      title: "Create User Accounts",
      description: "Add staff and assign roles",
      action: "Manage Users",
      link: "/users",
      icon: <Users className="h-5 w-5" />,
      status: "required",
    },
  ]

  const systemModules = [
    {
      name: "User Management",
      description: "Manage staff accounts, roles, and permissions",
      icon: <Users className="h-6 w-6" />,
      link: "/users",
      features: [
        "Create staff accounts",
        "Assign roles and permissions",
        "Manage location access",
        "Track user activity",
      ],
    },
    {
      name: "Location Management",
      description: "Configure spa locations and settings",
      icon: <MapPin className="h-6 w-6" />,
      link: "/admin/locations",
      features: [
        "Add new locations",
        "Configure location details",
        "Manage location settings",
        "View location statistics",
      ],
    },
    {
      name: "Room Management",
      description: "Set up treatment rooms and equipment",
      icon: <Building2 className="h-6 w-6" />,
      link: "/admin/rooms",
      features: ["Create treatment rooms", "Assign equipment", "Set room capacity", "Manage room bookings"],
    },
    {
      name: "Treatment Services",
      description: "Manage spa treatments and services",
      icon: <Stethoscope className="h-6 w-6" />,
      link: "/treatments",
      features: ["Add new treatments", "Set pricing and duration", "Manage categories", "Configure requirements"],
    },
    {
      name: "Appointment System",
      description: "Schedule and manage bookings",
      icon: <Calendar className="h-6 w-6" />,
      link: "/appointments",
      features: ["Book appointments", "Manage schedules", "Handle cancellations", "Send reminders"],
    },
    {
      name: "Client Management",
      description: "Maintain client profiles and history",
      icon: <Users className="h-6 w-6" />,
      link: "/clients",
      features: ["Create client profiles", "Track visit history", "Manage preferences", "Handle memberships"],
    },
    {
      name: "Package Management",
      description: "Create and manage treatment packages",
      icon: <Package className="h-6 w-6" />,
      link: "/packages",
      features: ["Create packages", "Set package pricing", "Track usage", "Manage renewals"],
    },
    {
      name: "Product Management",
      description: "Handle inventory and retail items",
      icon: <ShoppingCart className="h-6 w-6" />,
      link: "/test-inventory",
      features: ["Manage inventory", "Track stock levels", "Handle sales", "Generate reports"],
    },
  ]

  const dailyOperations = [
    {
      time: "Morning Routine",
      icon: <Clock className="h-5 w-5" />,
      tasks: [
        "Check system health status",
        "Review today's appointments",
        "Verify room availability",
        "Check equipment status",
        "Review staff schedules",
      ],
    },
    {
      time: "During the Day",
      icon: <Activity className="h-5 w-5" />,
      tasks: [
        "Book new appointments",
        "Manage client check-ins",
        "Update treatment records",
        "Handle room bookings",
        "Process payments",
      ],
    },
    {
      time: "End of Day",
      icon: <BarChart3 className="h-5 w-5" />,
      tasks: [
        "Review daily reports",
        "Update inventory",
        "Prepare tomorrow's schedule",
        "Backup important data",
        "Check system logs",
      ],
    },
  ]

  const troubleshootingGuide = [
    {
      issue: "API Connection Errors",
      symptoms: ["HTTP 403 errors", "Failed API responses", "Timeout errors"],
      solutions: [
        "Check internet connection",
        "Verify API credentials",
        "Restart the application",
        "Contact system administrator",
      ],
      severity: "high",
    },
    {
      issue: "Database Connection Issues",
      symptoms: ["Sample data not loading", "Database connection failed", "Slow response times"],
      solutions: [
        "Check database status",
        "Verify connection settings",
        "Run database tests",
        "Check server resources",
      ],
      severity: "critical",
    },
    {
      issue: "User Access Problems",
      symptoms: ["Cannot login", "Permission denied", "Role restrictions"],
      solutions: [
        "Verify user credentials",
        "Check user role assignments",
        "Reset user password",
        "Contact administrator",
      ],
      severity: "medium",
    },
    {
      issue: "Booking System Errors",
      symptoms: ["Cannot create bookings", "Room conflicts", "Schedule errors"],
      solutions: [
        "Check room availability",
        "Verify treatment requirements",
        "Update room equipment",
        "Refresh booking calendar",
      ],
      severity: "medium",
    },
  ]

  const quickAccessTools = [
    { name: "System Overview", link: "/system-overview", icon: <Monitor className="h-4 w-4" /> },
    { name: "API Testing", link: "/test-all-apis", icon: <Database className="h-4 w-4" /> },
    { name: "Environment Check", link: "/system-status", icon: <Settings className="h-4 w-4" /> },
    { name: "User Management", link: "/users", icon: <Users className="h-4 w-4" /> },
    { name: "Appointments", link: "/appointments", icon: <Calendar className="h-4 w-4" /> },
    { name: "Clients", link: "/clients", icon: <Users className="h-4 w-4" /> },
  ]

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <BookOpen className="h-8 w-8 text-blue-600" />
          <h1 className="text-4xl font-bold">Spa Management System</h1>
        </div>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Complete user guide and operations manual for your spa management system
        </p>
      </div>

      {/* Quick Access Panel */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Quick Access Panel
          </CardTitle>
          <CardDescription>Frequently used tools and functions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickAccessTools.map((tool, index) => (
              <Button key={index} variant="outline" className="h-auto p-4 flex flex-col gap-2 bg-transparent" asChild>
                <a href={tool.link}>
                  {tool.icon}
                  <span className="text-xs text-center">{tool.name}</span>
                </a>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeSection} onValueChange={setActiveSection} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="quickstart">Quick Start</TabsTrigger>
          <TabsTrigger value="modules">System Modules</TabsTrigger>
          <TabsTrigger value="operations">Daily Operations</TabsTrigger>
          <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                System Overview
              </CardTitle>
              <CardDescription>
                Your spa management system is a comprehensive solution for managing all aspects of your spa business
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold mb-3">Key Features</h3>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Complete appointment management
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Client profile management
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Treatment and service catalog
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Room and equipment management
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Staff and user management
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      Package and product management
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-3">System Requirements</h3>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-500" />
                      Modern web browser
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-500" />
                      Stable internet connection
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-500" />
                      User account with appropriate permissions
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-500" />
                      Database access (for administrators)
                    </li>
                  </ul>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-semibold mb-3">Getting Help</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <HelpCircle className="h-4 w-4 text-blue-500" />
                        <span className="font-medium">Documentation</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Complete user guides and API documentation</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Phone className="h-4 w-4 text-green-500" />
                        <span className="font-medium">Support</span>
                      </div>
                      <p className="text-sm text-muted-foreground">24/7 technical support available</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Mail className="h-4 w-4 text-purple-500" />
                        <span className="font-medium">Training</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Staff training and onboarding sessions</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quick Start Tab */}
        <TabsContent value="quickstart" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Quick Start Guide
              </CardTitle>
              <CardDescription>Follow these 6 essential steps to set up your spa management system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {quickStartSteps.map((step, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-bold">
                            {step.step}
                          </div>
                          <div className="flex items-center gap-3">
                            {step.icon}
                            <div>
                              <h3 className="font-semibold">{step.title}</h3>
                              <p className="text-sm text-muted-foreground">{step.description}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={step.status === "required" ? "destructive" : "default"}>{step.status}</Badge>
                          <Button variant="outline" size="sm" asChild>
                            <a href={step.link} className="flex items-center gap-1">
                              {step.action}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-800 mb-2">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Setup Complete!</span>
                </div>
                <p className="text-sm text-green-700">
                  Once you've completed all 6 steps, your spa management system will be fully operational and ready for
                  daily use.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Modules Tab */}
        <TabsContent value="modules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                System Modules
              </CardTitle>
              <CardDescription>Comprehensive guide to all system modules and their functionality</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                {systemModules.map((module, index) => (
                  <Card key={index} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-600">{module.icon}</div>
                        {module.name}
                      </CardTitle>
                      <CardDescription>{module.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <h4 className="font-medium">Key Features:</h4>
                        <ul className="space-y-1">
                          {module.features.map((feature, featureIndex) => (
                            <li key={featureIndex} className="flex items-center gap-2 text-sm">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        <Button variant="outline" size="sm" className="w-full mt-3 bg-transparent" asChild>
                          <a href={module.link} className="flex items-center gap-1">
                            Open {module.name}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Daily Operations Tab */}
        <TabsContent value="operations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Daily Operations Guide
              </CardTitle>
              <CardDescription>Essential daily routines and operational procedures</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {dailyOperations.map((operation, index) => (
                  <Card key={index} className="border-l-4 border-l-green-500">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-3">
                        {operation.icon}
                        {operation.time}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-2">
                        {operation.tasks.map((task, taskIndex) => (
                          <div key={taskIndex} className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-sm">{task}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2 text-blue-800 mb-2">
                  <Activity className="h-5 w-5" />
                  <span className="font-medium">Pro Tip</span>
                </div>
                <p className="text-sm text-blue-700">
                  Use the System Overview dashboard to monitor all these activities in real-time and ensure smooth daily
                  operations.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Troubleshooting Tab */}
        <TabsContent value="troubleshooting" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Troubleshooting Guide
              </CardTitle>
              <CardDescription>Common issues and their solutions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {troubleshootingGuide.map((issue, index) => (
                  <Card key={index} className="border-l-4 border-l-red-500">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{issue.issue}</CardTitle>
                        <Badge
                          variant={
                            issue.severity === "critical"
                              ? "destructive"
                              : issue.severity === "high"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {issue.severity}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Symptoms:</h4>
                        <ul className="space-y-1">
                          {issue.symptoms.map((symptom, symptomIndex) => (
                            <li key={symptomIndex} className="flex items-center gap-2 text-sm">
                              <AlertTriangle className="h-3 w-3 text-yellow-500" />
                              {symptom}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium mb-2">Solutions:</h4>
                        <ul className="space-y-1">
                          {issue.solutions.map((solution, solutionIndex) => (
                            <li key={solutionIndex} className="flex items-center gap-2 text-sm">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              {solution}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center gap-2 text-yellow-800 mb-2">
                  <HelpCircle className="h-5 w-5" />
                  <span className="font-medium">Need More Help?</span>
                </div>
                <p className="text-sm text-yellow-700 mb-3">
                  If you're still experiencing issues after trying these solutions, please contact our support team.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a href="/system-status">Check System Status</a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href="/test-all-apis">Run Diagnostics</a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
