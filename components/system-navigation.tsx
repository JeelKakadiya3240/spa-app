"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Settings,
  TestTube,
  BarChart3,
  Users,
  MapPin,
  Calendar,
  Package,
  Activity,
  Database,
  Shield,
  BookOpen,
  Home,
  Building,
  Bed,
  Stethoscope,
} from "lucide-react"
import Link from "next/link"

interface NavigationItem {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  badge?: string
  badgeVariant?: "default" | "secondary" | "destructive" | "outline"
}

interface NavigationSection {
  title: string
  description: string
  items: NavigationItem[]
}

export default function SystemNavigation() {
  const navigationSections: NavigationSection[] = [
    {
      title: "Dashboard & Overview",
      description: "Main dashboard and system overview pages",
      items: [
        {
          title: "Main Dashboard",
          description: "Primary dashboard with key metrics and quick actions",
          href: "/dashboard",
          icon: <Home className="h-5 w-5" />,
        },
        {
          title: "System Overview",
          description: "Complete system architecture and component overview",
          href: "/system-overview",
          icon: <Database className="h-5 w-5" />,
        },
        {
          title: "User Guide",
          description: "Comprehensive user guide and documentation",
          href: "/user-guide",
          icon: <BookOpen className="h-5 w-5" />,
        },
      ],
    },
    {
      title: "Administration",
      description: "Administrative functions and management tools",
      items: [
        {
          title: "User Management",
          description: "Manage staff users, roles, and permissions",
          href: "/users",
          icon: <Users className="h-5 w-5" />,
        },
        {
          title: "Location Management",
          description: "Manage business locations and settings",
          href: "/admin/locations",
          icon: <MapPin className="h-5 w-5" />,
        },
        {
          title: "Room Management",
          description: "Manage treatment rooms and equipment assignments",
          href: "/admin/rooms",
          icon: <Bed className="h-5 w-5" />,
          badge: "Updated",
          badgeVariant: "default",
        },
        {
          title: "Treatment Management",
          description: "Manage treatments, categories, and pricing",
          href: "/treatments",
          icon: <Stethoscope className="h-5 w-5" />,
        },
        {
          title: "System Management",
          description: "Advanced system configuration and settings",
          href: "/admin/management",
          icon: <Settings className="h-5 w-5" />,
        },
      ],
    },
    {
      title: "Client & Booking Management",
      description: "Client management and appointment booking",
      items: [
        {
          title: "Client Management",
          description: "Manage client profiles and information",
          href: "/clients",
          icon: <Users className="h-5 w-5" />,
        },
        {
          title: "Appointments",
          description: "View and manage appointments",
          href: "/appointments",
          icon: <Calendar className="h-5 w-5" />,
        },
        {
          title: "Room Bookings",
          description: "Advanced room booking management",
          href: "/admin/room-bookings",
          icon: <Calendar className="h-5 w-5" />,
          badge: "New",
          badgeVariant: "default",
        },
        {
          title: "Package Management",
          description: "Manage treatment packages and memberships",
          href: "/packages",
          icon: <Package className="h-5 w-5" />,
        },
      ],
    },
    {
      title: "Testing & Development",
      description: "Testing tools and development utilities",
      items: [
        {
          title: "System Health",
          description: "Monitor system health and API status",
          href: "/system-health",
          icon: <Activity className="h-5 w-5" />,
          badge: "New",
          badgeVariant: "default",
        },
        {
          title: "Room Equipment API Test",
          description: "Test room equipment APIs and database structure",
          href: "/test-room-equipment-api",
          icon: <TestTube className="h-5 w-5" />,
          badge: "New",
          badgeVariant: "default",
        },
        {
          title: "System Status",
          description: "Detailed system status and diagnostics",
          href: "/system-status",
          icon: <Shield className="h-5 w-5" />,
        },
        {
          title: "Test All APIs",
          description: "Comprehensive API testing suite",
          href: "/test-all-apis",
          icon: <TestTube className="h-5 w-5" />,
        },
        {
          title: "Test Complete Booking",
          description: "Test the complete booking workflow",
          href: "/test-complete-booking",
          icon: <Calendar className="h-5 w-5" />,
        },
        {
          title: "Test Integrated Booking",
          description: "Test integrated booking with room assignments",
          href: "/integrated-booking",
          icon: <Building className="h-5 w-5" />,
        },
      ],
    },
    {
      title: "Analytics & Reports",
      description: "Business analytics and reporting tools",
      items: [
        {
          title: "Analytics Dashboard",
          description: "Booking analytics and business insights",
          href: "/admin/analytics",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "Reports",
          description: "Generate business reports and summaries",
          href: "/reports",
          icon: <BarChart3 className="h-5 w-5" />,
        },
      ],
    },
    {
      title: "Client Portal",
      description: "Client-facing pages and booking interfaces",
      items: [
        {
          title: "Client Login",
          description: "Client authentication and account access",
          href: "/client-login",
          icon: <Shield className="h-5 w-5" />,
        },
        {
          title: "My Account",
          description: "Client account management and booking history",
          href: "/my-account",
          icon: <Users className="h-5 w-5" />,
        },
        {
          title: "Book Appointment",
          description: "Simple appointment booking interface",
          href: "/book-appointment",
          icon: <Calendar className="h-5 w-5" />,
        },
        {
          title: "Location Booking",
          description: "Location-specific booking pages",
          href: "/locations",
          icon: <MapPin className="h-5 w-5" />,
        },
      ],
    },
  ]

  return (
    <div className="space-y-8">
      {navigationSections.map((section, sectionIndex) => (
        <div key={sectionIndex}>
          <div className="mb-4">
            <h2 className="text-2xl font-bold">{section.title}</h2>
            <p className="text-muted-foreground">{section.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {section.items.map((item, itemIndex) => (
              <Card key={itemIndex} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-lg">
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <span>{item.title}</span>
                    </div>
                    {item.badge && (
                      <Badge variant={item.badgeVariant || "secondary"} className="text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground mb-4">{item.description}</p>
                  <Button asChild className="w-full">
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
