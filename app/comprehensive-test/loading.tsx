import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Users,
  MapPin,
  Calendar,
  Package,
  TestTube,
  Activity,
  Building,
  UserCheck,
  Wrench,
  BarChart3,
  Loader2,
} from "lucide-react"

export default function ComprehensiveTestLoading() {
  const testSections = [
    { name: "User Management", icon: Users },
    { name: "Location Management", icon: MapPin },
    { name: "Client Management", icon: UserCheck },
    { name: "Treatment Management", icon: Package },
    { name: "Booking System", icon: Calendar },
    { name: "Room Management", icon: Building },
    { name: "Equipment Management", icon: Wrench },
    { name: "Analytics & Reports", icon: BarChart3 },
    { name: "System Health", icon: Activity },
  ]

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Comprehensive System Testing</h1>
          <p className="text-muted-foreground">Test all system functions and APIs</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm">
            <Badge variant="outline" className="mr-2">
              <Skeleton className="h-4 w-8" />
            </Badge>
            <Badge variant="destructive" className="mr-2">
              <Skeleton className="h-4 w-8" />
            </Badge>
            <Badge variant="secondary">
              <Skeleton className="h-4 w-12" />
            </Badge>
          </div>
          <Button disabled className="bg-blue-600">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading...
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Test Sections Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test Sections</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {testSections.map((section, index) => {
                  const Icon = section.icon
                  return (
                    <div
                      key={section.name}
                      className={`w-full flex items-center justify-between p-3 ${
                        index === 0 ? "bg-blue-50 border-r-2 border-blue-600" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span className="text-sm font-medium">{section.name}</span>
                      </div>
                      <Loader2 className="h-3 w-3 animate-spin" />
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Test Results */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  <Skeleton className="h-6 w-40" />
                </CardTitle>
                <div className="mt-2">
                  <Skeleton className="h-4 w-60" />
                </div>
              </div>
              <Button variant="outline" disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </Button>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <TestTube className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Loading test environment...</p>
                <div className="mt-4 space-y-2">
                  <Skeleton className="h-4 w-48 mx-auto" />
                  <Skeleton className="h-4 w-36 mx-auto" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Test Data Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>
            <Skeleton className="h-6 w-48" />
          </CardTitle>
          <div className="mt-2">
            <Skeleton className="h-4 w-72" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex space-x-1 border-b">
              {["User", "Location", "Client", "Treatment", "Booking"].map((tab) => (
                <div key={tab} className="px-3 py-2">
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
