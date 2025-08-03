import type React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  Calendar,
  Users,
  MapPin,
  Package,
  BarChart3,
  Settings,
  TestTube,
  Activity,
  BookOpen,
  Shield,
  Database,
  Stethoscope,
  Building,
  UserCheck,
  ClipboardList,
  Heart,
  Zap,
  Globe,
  Monitor,
} from "lucide-react"

interface NavigationItem {
  title: string
  description: string
  href: string
  icon: React.ComponentType<{ className?: string }>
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
    title: "Admin Management",
    description: "Core administrative functions and system management",
    items: [
      {
        title: "Dashboard",
        description: "Main administrative dashboard with system overview",
        href: "/dashboard",
        icon: BarChart3,
      },
      {
        title: "User Management",
        description: "Manage staff users, roles, and permissions",
        href: "/users",
        icon: Users,
      },
      {
        title: "Location Management",
        description: "Manage spa locations and their settings",
        href: "/admin/locations",
        icon: MapPin,
      },
      {
        title: "Room Management",
        description: "Manage treatment rooms and equipment assignments",
        href: "/admin/rooms",
        icon: Building,
      },
      {
        title: "Treatment Management",
        description: "Manage treatments, categories, and pricing",
        href: "/treatments",
        icon: Stethoscope,
      },
      {
        title: "System Management",
        description: "Comprehensive system administration tools",
        href: "/admin/management",
        icon: Settings,
      },
    ],
  },
  {
    title: "Booking & Appointments",
    description: "Appointment scheduling and booking management",
    items: [
      {
        title: "Appointments",
        description: "View and manage all appointments",
        href: "/appointments",
        icon: Calendar,
      },
      {
        title: "Room Bookings",
        description: "Manage room reservations and availability",
        href: "/admin/room-bookings",
        icon: Building,
      },
      {
        title: "Integrated Booking",
        description: "Complete booking workflow with room selection",
        href: "/integrated-booking",
        icon: ClipboardList,
        badge: "New",
      },
      {
        title: "Enhanced Booking",
        description: "Advanced booking system with equipment management",
        href: "/enhanced-booking",
        icon: Zap,
      },
      {
        title: "Simple Booking",
        description: "Quick appointment booking interface",
        href: "/test-booking",
        icon: Calendar,
      },
    ],
  },
  {
    title: "Client Management",
    description: "Client profiles, packages, and customer service",
    items: [
      {
        title: "Clients",
        description: "Manage client profiles and information",
        href: "/clients",
        icon: Users,
      },
      {
        title: "Client Login",
        description: "Client portal login interface",
        href: "/client-login",
        icon: UserCheck,
      },
      {
        title: "My Account",
        description: "Client account management portal",
        href: "/my-account",
        icon: Shield,
      },
      {
        title: "Package Management",
        description: "Manage treatment packages and memberships",
        href: "/packages",
        icon: Package,
      },
      {
        title: "First Visit Forms",
        description: "New client intake and first visit processing",
        href: "/first-visit",
        icon: Heart,
      },
    ],
  },
  {
    title: "Analytics & Reports",
    description: "Business intelligence and performance monitoring",
    items: [
      {
        title: "Analytics Dashboard",
        description: "Comprehensive business analytics and insights",
        href: "/admin/analytics",
        icon: BarChart3,
      },
      {
        title: "Reports",
        description: "Generate and view business reports",
        href: "/reports",
        icon: ClipboardList,
      },
      {
        title: "Booking Analytics",
        description: "Room and booking performance analytics",
        href: "/admin/bookings",
        icon: Activity,
      },
    ],
  },
  {
    title: "System Testing",
    description: "Development and testing tools for system validation",
    items: [
      {
        title: "System Health",
        description: "Monitor overall system health and API status",
        href: "/system-health",
        icon: Activity,
        badge: "Updated",
        badgeVariant: "secondary",
      },
      {
        title: "Room Equipment API Test",
        description: "Test room equipment APIs and database structure",
        href: "/test-room-equipment-api",
        icon: TestTube,
        badge: "Updated",
        badgeVariant: "secondary",
      },
      {
        title: "System Overview",
        description: "Complete system architecture and component overview",
        href: "/system-overview",
        icon: Monitor,
      },
      {
        title: "All APIs Test",
        description: "Comprehensive API testing suite",
        href: "/test-all-apis",
        icon: Database,
      },
      {
        title: "System Status",
        description: "Real-time system status and performance metrics",
        href: "/system-status",
        icon: Globe,
      },
    ],
  },
  {
    title: "Documentation",
    description: "System documentation and user guides",
    items: [
      {
        title: "User Guide",
        description: "Complete user guide and system documentation",
        href: "/user-guide",
        icon: BookOpen,
      },
      {
        title: "Settings",
        description: "System settings and configuration",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
]

export default function SystemNavigation() {
  return (
    <div className="space-y-8">
      {navigationSections.map((section, sectionIndex) => (
        <div key={sectionIndex} className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
            <p className="text-muted-foreground">{section.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {section.items.map((item, itemIndex) => (
              <Card key={itemIndex} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-lg">
                    <div className="flex items-center gap-2">
                      <item.icon className="h-5 w-5" />
                      <span>{item.title}</span>
                    </div>
                    {item.badge && (
                      <Badge variant={item.badgeVariant || "default"} className="text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="text-sm">{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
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
