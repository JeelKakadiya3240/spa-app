"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  Users,
  MapPin,
  Wrench,
  Activity,
  TestTube,
  Settings,
  BarChart3,
  Database,
  Stethoscope,
  Building,
  UserCheck,
  ClipboardList,
  Package,
  Shield,
  Zap,
  BookOpen,
} from "lucide-react"
import Link from "next/link"

interface NavigationItem {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  badge?: string
  category: string
}

const navigationItems: NavigationItem[] = [
  // Admin & Management
  {
    title: "Dashboard",
    description: "Main dashboard with overview and quick actions",
    href: "/dashboard",
    icon: <BarChart3 className="h-5 w-5" />,
    category: "Admin & Management",
  },
  {
    title: "User Management",
    description: "Manage staff users, roles, and permissions",
    href: "/users",
    icon: <Users className="h-5 w-5" />,
    category: "Admin & Management",
  },
  {
    title: "Location Management",
    description: "Manage spa locations and their settings",
    href: "/admin/locations",
    icon: <MapPin className="h-5 w-5" />,
    category: "Admin & Management",
  },
  {
    title: "Room Management",
    description: "Manage treatment rooms and equipment assignments",
    href: "/admin/rooms",
    icon: <Building className="h-5 w-5" />,
    badge: "Updated",
    category: "Admin & Management",
  },
  {
    title: "Treatment Management",
    description: "Manage treatments, categories, and pricing",
    href: "/treatments",
    icon: <Stethoscope className="h-5 w-5" />,
    category: "Admin & Management",
  },
  {
    title: "Package Management",
    description: "Create and manage treatment packages",
    href: "/packages",
    icon: <Package className="h-5 w-5" />,
    category: "Admin & Management",
  },

  // Booking & Appointments
  {
    title: "Appointments",
    description: "View and manage all appointments",
    href: "/appointments",
    icon: <Calendar className="h-5 w-5" />,
    category: "Booking & Appointments",
  },
  {
    title: "Room Bookings",
    description: "Manage room reservations and availability",
    href: "/admin/room-bookings",
    icon: <ClipboardList className="h-5 w-5" />,
    badge: "New",
    category: "Booking & Appointments",
  },
  {
    title: "Integrated Booking",
    description: "Complete booking workflow with room selection",
    href: "/integrated-booking",
    icon: <Zap className="h-5 w-5" />,
    badge: "Featured",
    category: "Booking & Appointments",
  },
  {
    title: "Enhanced Booking",
    description: "Advanced booking system with equipment requirements",
    href: "/enhanced-booking",
    icon: <Settings className="h-5 w-5" />,
    category: "Booking & Appointments",
  },

  // Client Management
  {
    title: "Client Management",
    description: "Manage client profiles and information",
    href: "/clients",
    icon: <UserCheck className="h-5 w-5" />,
    category: "Client Management",
  },
  {
    title: "Client Login",
    description: "Client portal for bookings and account management",
    href: "/client-login",
    icon: <Shield className="h-5 w-5" />,
    category: "Client Management",
  },
  {
    title: "My Account",
    description: "Client account management and booking history",
    href: "/my-account",
    icon: <UserCheck className="h-5 w-5" />,
    category: "Client Management",
  },

  // Testing & Development
  {
    title: "System Health",
    description: "Monitor system health and API status",
    href: "/system-health",
    icon: <Activity className="h-5 w-5" />,
    badge: "Updated",
    category: "Testing & Development",
  },
  {
    title: "Room Equipment API Test",
    description: "Test room equipment APIs and database structure",
    href: "/test-room-equipment-api",
    icon: <TestTube className="h-5 w-5" />,
    badge: "New",
    category: "Testing & Development",
  },
  {
    title: "System Status",
    description: "Detailed system status and diagnostics",
    href: "/system-status",
    icon: <Database className="h-5 w-5" />,
    category: "Testing & Development",
  },
  {
    title: "Test All APIs",
    description: "Comprehensive API testing suite",
    href: "/test-all-apis",
    icon: <Wrench className="h-5 w-5" />,
    category: "Testing & Development",
  },
  {
    title: "System Overview",
    description: "Architecture overview and system documentation",
    href: "/system-overview",
    icon: <BookOpen className="h-5 w-5" />,
    category: "Testing & Development",
  },

  // Analytics & Reports
  {
    title: "Analytics Dashboard",
    description: "Booking analytics and performance metrics",
    href: "/admin/analytics",
    icon: <BarChart3 className="h-5 w-5" />,
    category: "Analytics & Reports",
  },
  {
    title: "Reports",
    description: "Generate and view business reports",
    href: "/reports",
    icon: <ClipboardList className="h-5 w-5" />,
    category: "Analytics & Reports",
  },

  // Settings & Configuration
  {
    title: "Settings",
    description: "System settings and configuration",
    href: "/settings",
    icon: <Settings className="h-5 w-5" />,
    category: "Settings & Configuration",
  },
  {
    title: "User Guide",
    description: "Complete user guide and documentation",
    href: "/user-guide",
    icon: <BookOpen className="h-5 w-5" />,
    category: "Settings & Configuration",
  },
]

const categories = Array.from(new Set(navigationItems.map((item) => item.category)))

export default function SystemNavigation() {
  return (
    <div className="space-y-8">
      {categories.map((category) => (
        <div key={category} className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">{category}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {navigationItems
              .filter((item) => item.category === category)
              .map((item) => (
                <Card key={item.href} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between text-base">
                      <div className="flex items-center gap-2">
                        {item.icon}
                        <span>{item.title}</span>
                      </div>
                      {item.badge && (
                        <Badge
                          variant={
                            item.badge === "New"
                              ? "default"
                              : item.badge === "Updated"
                                ? "secondary"
                                : item.badge === "Featured"
                                  ? "destructive"
                                  : "outline"
                          }
                          className="text-xs"
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-sm text-muted-foreground mb-4">{item.description}</p>
                    <Button asChild className="w-full bg-transparent" variant="outline">
                      <Link href={item.href}>Visit Page</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      ))}
    </div>
  )
}
