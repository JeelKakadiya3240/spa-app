"use client"

import type React from "react"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Activity,
  Settings,
  TestTube,
  Database,
  Users,
  MapPin,
  Calendar,
  Package,
  Wrench,
  BarChart3,
  Shield,
  Home,
} from "lucide-react"

interface NavigationItem {
  title: string
  href: string
  description: string
  icon: React.ReactNode
  category: "admin" | "testing" | "management" | "dashboard"
  status?: "new" | "updated" | "beta"
}

const navigationItems: NavigationItem[] = [
  // Dashboard & Overview
  {
    title: "Dashboard",
    href: "/dashboard",
    description: "Main dashboard overview",
    icon: <Home className="h-4 w-4" />,
    category: "dashboard",
  },
  {
    title: "System Health",
    href: "/system-health",
    description: "Monitor all system components",
    icon: <Activity className="h-4 w-4" />,
    category: "testing",
    status: "new",
  },
  {
    title: "System Overview",
    href: "/system-overview",
    description: "Complete system architecture view",
    icon: <BarChart3 className="h-4 w-4" />,
    category: "dashboard",
  },

  // Testing Pages
  {
    title: "Room Equipment API Test",
    href: "/test-room-equipment-api",
    description: "Test room equipment APIs and structure",
    icon: <TestTube className="h-4 w-4" />,
    category: "testing",
    status: "updated",
  },
  {
    title: "Test All APIs",
    href: "/test-all-apis",
    description: "Comprehensive API testing suite",
    icon: <Database className="h-4 w-4" />,
    category: "testing",
  },
  {
    title: "System Status",
    href: "/system-status",
    description: "Real-time system status monitoring",
    icon: <Shield className="h-4 w-4" />,
    category: "testing",
  },

  // Admin & Management
  {
    title: "Admin Management",
    href: "/admin/management",
    description: "Central admin management hub",
    icon: <Settings className="h-4 w-4" />,
    category: "admin",
  },
  {
    title: "Room Management",
    href: "/admin/rooms",
    description: "Manage rooms and equipment",
    icon: <Wrench className="h-4 w-4" />,
    category: "admin",
  },
  {
    title: "Location Management",
    href: "/admin/locations",
    description: "Manage spa locations",
    icon: <MapPin className="h-4 w-4" />,
    category: "admin",
  },
  {
    title: "User Management",
    href: "/users",
    description: "Manage staff and users",
    icon: <Users className="h-4 w-4" />,
    category: "admin",
  },

  // Booking & Operations
  {
    title: "Room Bookings",
    href: "/admin/room-bookings",
    description: "Manage room bookings and schedules",
    icon: <Calendar className="h-4 w-4" />,
    category: "management",
  },
  {
    title: "Package Management",
    href: "/packages",
    description: "Manage treatment packages",
    icon: <Package className="h-4 w-4" />,
    category: "management",
  },
  {
    title: "Analytics",
    href: "/admin/analytics",
    description: "Booking and performance analytics",
    icon: <BarChart3 className="h-4 w-4" />,
    category: "dashboard",
  },
]

export default function SystemNavigation() {
  const pathname = usePathname()

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "admin":
        return "border-red-200 bg-red-50"
      case "testing":
        return "border-blue-200 bg-blue-50"
      case "management":
        return "border-green-200 bg-green-50"
      case "dashboard":
        return "border-purple-200 bg-purple-50"
      default:
        return "border-gray-200 bg-gray-50"
    }
  }

  const getCategoryTitle = (category: string) => {
    switch (category) {
      case "admin":
        return "Administration"
      case "testing":
        return "Testing & Monitoring"
      case "management":
        return "Operations Management"
      case "dashboard":
        return "Dashboards & Analytics"
      default:
        return "Other"
    }
  }

  const groupedItems = navigationItems.reduce(
    (acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = []
      }
      acc[item.category].push(item)
      return acc
    },
    {} as Record<string, NavigationItem[]>,
  )

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">JSO Spa System Navigation</h1>
        <p className="text-muted-foreground">Access all system components, testing tools, and management interfaces</p>
      </div>

      {Object.entries(groupedItems).map(([category, items]) => (
        <Card key={category} className={getCategoryColor(category)}>
          <CardHeader>
            <CardTitle className="text-lg">{getCategoryTitle(category)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant={pathname === item.href ? "default" : "outline"}
                    className="w-full h-auto p-4 justify-start"
                  >
                    <div className="flex items-start gap-3 text-left">
                      <div className="mt-0.5">{item.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{item.title}</span>
                          {item.status && (
                            <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                              {item.status}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                      </div>
                    </div>
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      <Card className="border-yellow-200 bg-yellow-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm">
            <TestTube className="h-4 w-4 text-yellow-600" />
            <span className="font-medium">Quick Testing Tip:</span>
            <span className="text-muted-foreground">
              Start with "System Health" to verify all components, then use specific test pages for detailed debugging.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
