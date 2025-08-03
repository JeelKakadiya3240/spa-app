import { SystemNavigation } from "@/components/system-navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Navigation, Compass, Map } from "lucide-react"

export default function NavigationPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <Navigation className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">System Navigation</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-3xl">
            Explore all available features and tools in the spa management system. Navigate to different sections to
            manage appointments, clients, treatments, and system administration.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <Compass className="h-5 w-5 text-green-600" />
                <CardTitle className="text-lg">Core Features</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600 mb-1">15+</div>
              <CardDescription>Essential management tools for daily operations</CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <Map className="h-5 w-5 text-blue-600" />
                <CardTitle className="text-lg">Admin Tools</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600 mb-1">10+</div>
              <CardDescription>Advanced administration and configuration options</CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <Navigation className="h-5 w-5 text-purple-600" />
                <CardTitle className="text-lg">Testing Tools</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600 mb-1">8+</div>
              <CardDescription>Development and testing utilities for system monitoring</CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Sections */}
        <SystemNavigation />
      </div>
    </div>
  )
}
