"use client"

import type React from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  Users,
  MapPin,
  Settings,
  BarChart3,
  TestTube,
  Activity,
  Database,
  Stethoscope,
  Package,
  ShoppingCart,
  UserCheck,
  Building,
  Wrench,
  BookOpen,
} from "lucide-react"
import Link from "next/link"

interface NavigationItem {
  title: string
  description: string
  href: string
  icon: React.ComponentType<any>
  badge?: string
  badgeVariant?: "default" | "secondary" | "destructive" | "outline"
}

interface NavigationSection {
  title: string
  description: string
  items: NavigationItem[]
}

const navigationSections: NavigationSection[] = [
  {
    title: "Core Management",
    description: "Essential spa management features",
    items: [
      {
        title: "Dashboard",
        description: "Main dashboard with overview and quick actions",
        href: "/dashboard",
        icon: BarChart3,
      },
      {
        title: "Appointments",
        description: "View and manage all appointments",
        href: "/appointments",
        icon: Calendar,
      },
      {
        title: "Clients",
        description: "Client management and profiles",
        href: "/clients",
        icon: Users,
      },
      {
        title: "Locations",
        description: "Manage spa locations and settings",
        href: "/locations",
        icon: MapPin,
      },
      {
        title: "Treatments",
        description: "Treatment catalog and pricing",
        href: "/treatments",
        icon: Stethoscope,
      },
    ],
  },
  {
    title: "Advanced Features",
    description: "Package management and inventory",
    items: [
      {
        title: "Packages",
        description: "Treatment packages and memberships",
        href: "/packages",
        icon: Package,
      },
      {
        title: "Products",
        description: "Product inventory and sales",
        href: "/test-inventory",
        icon: ShoppingCart,
      },
      {
        title: "Users",
        description: "Staff and user management",
        href: "/users",
        icon: UserCheck,
      },
      {
        title: "Settings",
        description: "System configuration and preferences",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
  {
    title: "Admin Tools",
    description: "Administrative and management tools",
    items: [
      {
        title: "Admin Management",
        description: "Comprehensive admin tools and settings",
        href: "/admin/management",
        icon: Wrench,
      },
      {
        title: "Room Management",
        description: "Manage treatment rooms and equipment",
        href: "/admin/rooms",
        icon: Building,
      },
      {
        title: "Location Admin",
        description: "Location-specific administration",
        href: "/admin/locations",
        icon: MapPin,
      },
      {
        title: "Analytics",
        description: "Booking and performance analytics",
        href: "/admin/analytics",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "Booking Systems",
    description: "Various booking interfaces and workflows",
    items: [
      {
        title: "Simple Booking",
        description: "Basic appointment booking form",
        href: "/book-appointment",
        icon: Calendar,
      },
      {
        title: "Enhanced Booking",
        description: "Advanced booking with room selection",
        href: "/enhanced-booking",
        icon: Calendar,
        badge: "Enhanced",
        badgeVariant: "secondary",
      },
      {
        title: "Integrated Booking",
        description: "Complete booking workflow with all features",
        href: "/integrated-booking",
        icon: Calendar,
        badge: "Full Featured",
        badgeVariant: "default",
      },
      {
        title: "Location Booking",
        description: "Location-specific booking interface",
        href: "/locations/downtown-spa/book",
        icon: MapPin,
      },
    ],
  },
  {
    title: "Testing & Development",
    description: "System testing and development tools",
    items: [
      {
        title: "System Health",
        description: "Monitor system health and API status",
        href: "/system-health",
        icon: Activity,
        badge: "Monitor",
        badgeVariant: "outline",
      },
      {
        title: "API Tests",
        description: "Test room equipment and system APIs",
        href: "/test-room-equipment-api",
        icon: TestTube,
        badge: "Testing",
        badgeVariant: "secondary",
      },
      {
        title: "All API Tests",
        description: "Comprehensive API testing suite",
        href: "/test-all-apis",
        icon: Database,
        badge: "Dev",
        badgeVariant: "outline",
      },
      {
        title: "System Overview",
        description: "Technical system architecture overview",
        href: "/system-overview",
        icon: BookOpen,
      },
    ],
  },
  {
    title: "Client Features",
    description: "Client-facing features and interfaces",
    items: [
      {
        title: "Client Login",
        description: "Client portal login and authentication",
        href: "/client-login",
        icon: UserCheck,
      },
      {
        title: "My Account",
        description: "Client account management",
        href: "/my-account",
        icon: Users,
      },
      {
        title: "First Visit",
        description: "New client onboarding flow",
        href: "/first-visit",
        icon: UserCheck,
        badge: "New",
        badgeVariant: "default",
      },
    ],
  },
]

export function SystemNavigation() {
  return (
    <div className="space-y-8">
      {navigationSections.map((section) => (
        <div key={section.title}>
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-gray-900">{section.title}</h2>
            <p className="text-gray-600">{section.description}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {section.items.map((item) => {
              const IconComponent = item.icon
              return (
                <Card key={item.href} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <IconComponent className="h-5 w-5 text-blue-600" />
                        <CardTitle className="text-lg">{item.title}</CardTitle>
                      </div>
                      {item.badge && <Badge variant={item.badgeVariant || "default"}>{item.badge}</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <CardDescription className="mb-4">{item.description}</CardDescription>
                    <Link href={item.href}>
                      <Button variant="outline" className="w-full bg-transparent">
                        Visit Page
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
