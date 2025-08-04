import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, MapPin, Calendar, Package, Building, UserCheck, Wrench, BarChart3, Activity } from "lucide-react"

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
        <div className="space-y-2">
          <Skeleton className="h-8 w-80" />
          <Skeleton className="h-4 w-60" />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-16" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
      </div>

      {/* Alert */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-96" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {testSections.map((section, index) => {
                  const Icon = section.icon
                  return (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 ${
                        index === 0 ? "bg-blue-50 border-r-2 border-blue-600" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-400">{section.name}</span>
                      </div>
                      <div className="flex gap-1">
                        <Skeleton className="h-4 w-6" />
                        <Skeleton className="h-4 w-6" />
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-60" />
              </div>
              <Skeleton className="h-10 w-24" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Loading test results */}
                {[1, 2, 3].map((index) => (
                  <Card key={index} className="border-l-4 border-l-gray-300">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-4 rounded-full" />
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-4 w-12" />
                        </div>
                      </div>
                      <Skeleton className="h-4 w-80 mt-2" />
                      <div className="mt-3">
                        <Skeleton className="h-3 w-32" />
                        <div className="mt-2 bg-gray-50 p-2 rounded">
                          <Skeleton className="h-20 w-full" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Test Data Configuration */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-2">
              {["User", "Location", "Client", "Treatment", "Booking"].map((tab, index) => (
                <Skeleton key={index} className="h-8 w-20" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
