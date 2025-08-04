import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Code, Search } from "lucide-react"

export default function FunctionExplorerLoading() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Function Explorer</h1>
          <p className="text-muted-foreground">Browse and test all system functions</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-green-50">
            <Skeleton className="h-4 w-16" />
          </Badge>
          <Badge variant="outline" className="bg-yellow-50">
            <Skeleton className="h-4 w-12" />
          </Badge>
          <Badge variant="outline" className="bg-red-50">
            <Skeleton className="h-4 w-14" />
          </Badge>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="Loading functions..." disabled className="pl-10" />
            </div>
            <div className="w-full md:w-48">
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="w-full md:w-32">
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading indicator */}
      <div className="text-sm text-muted-foreground mb-4">
        <Skeleton className="h-4 w-48" />
      </div>

      {/* Function Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 12 }).map((_, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base">
                    <Skeleton className="h-5 w-32" />
                  </CardTitle>
                  <div className="mt-1">
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Badge className="text-xs">
                  <Skeleton className="h-4 w-16" />
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="mb-4">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </div>

              <div className="mb-3">
                <Skeleton className="h-3 w-20 mb-1" />
                <div className="flex flex-wrap gap-1">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-14" />
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 bg-transparent" disabled>
                  <Skeleton className="h-3 w-3 mr-1" />
                  <Skeleton className="h-4 w-8" />
                </Button>
                <Button size="sm" disabled className="bg-blue-600">
                  <Skeleton className="h-3 w-3 mr-1" />
                  <Skeleton className="h-4 w-8" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Loading state message */}
      <Card>
        <CardContent className="text-center py-8">
          <Code className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Loading system functions...</p>
          <p className="text-sm text-gray-400 mt-2">Please wait while we catalog all available functions</p>
        </CardContent>
      </Card>
    </div>
  )
}
