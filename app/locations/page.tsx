"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Sidebar } from "@/components/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  MapPin,
  Users,
  Stethoscope,
  MoreVertical,
  Plus,
  Search,
  RefreshCw,
  Download,
  Edit,
  Copy,
  Trash2,
  Eye,
} from "lucide-react"
import { getAllLocations, getLocationStats, type Location, type LocationStats } from "@/lib/locations"
import { toast } from "sonner"

interface LocationWithStats extends Location {
  stats?: LocationStats
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [filteredLocations, setFilteredLocations] = useState<LocationWithStats[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchLocations = async () => {
    try {
      setIsLoading(true)
      const result = await getAllLocations()

      if (result.success && result.locations) {
        // Fetch stats for each location
        const locationsWithStats = await Promise.all(
          result.locations.map(async (location) => {
            try {
              const stats = await getLocationStats(location.id)
              return { ...location, stats }
            } catch (error) {
              console.error(`Error fetching stats for location ${location.id}:`, error)
              return {
                ...location,
                stats: { totalTreatments: 0, activeTreatments: 0, totalStaff: 0, activeStaff: 0 },
              }
            }
          }),
        )

        setLocations(locationsWithStats)
        setFilteredLocations(locationsWithStats)
      } else {
        toast.error(result.error || "Failed to fetch locations")
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
      toast.error("Failed to fetch locations")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchLocations()
    setIsRefreshing(false)
    toast.success("Locations refreshed")
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    if (!term.trim()) {
      setFilteredLocations(locations)
    } else {
      const filtered = locations.filter(
        (location) =>
          location.name.toLowerCase().includes(term.toLowerCase()) ||
          location.address?.toLowerCase().includes(term.toLowerCase()) ||
          location.city?.toLowerCase().includes(term.toLowerCase()) ||
          location.slug.toLowerCase().includes(term.toLowerCase()),
      )
      setFilteredLocations(filtered)
    }
  }

  const handleExport = () => {
    const csvContent = [
      ["Name", "Slug", "Address", "City", "State", "Phone", "Email", "Active", "Staff", "Treatments"].join(","),
      ...filteredLocations.map((location) =>
        [
          location.name,
          location.slug,
          location.address || "",
          location.city || "",
          location.state || "",
          location.phone || "",
          location.email || "",
          location.is_active ? "Yes" : "No",
          location.stats?.totalStaff || 0,
          location.stats?.totalTreatments || 0,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "locations.csv"
    a.click()
    window.URL.revokeObjectURL(url)
    toast.success("Locations exported successfully")
  }

  const handleLocationAction = (action: string, location: Location) => {
    switch (action) {
      case "view":
        window.open(`/locations/${location.slug}`, "_blank")
        break
      case "edit":
        // Navigate to edit page or open edit modal
        toast.info(`Edit functionality for ${location.name} - Coming soon`)
        break
      case "duplicate":
        toast.info(`Duplicate functionality for ${location.name} - Coming soon`)
        break
      case "delete":
        toast.info(`Delete functionality for ${location.name} - Coming soon`)
        break
      default:
        break
    }
  }

  useEffect(() => {
    fetchLocations()
  }, [])

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="h-6 w-6" />
                Locations
              </h1>
              <p className="text-gray-600 mt-1">Manage your clinic locations and settings</p>
            </div>
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Actions
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleRefresh} disabled={isRefreshing}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
                    Refresh Locations
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExport}>
                    <Download className="h-4 w-4 mr-2" />
                    Export to CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Location
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search locations..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-200 rounded"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredLocations.length === 0 ? (
            <div className="text-center py-12">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? "No locations found" : "No locations yet"}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm ? "Try adjusting your search terms" : "Get started by creating your first location"}
              </p>
              {!searchTerm && (
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Location
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLocations.map((location) => (
                <Card key={location.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          {location.name}
                          <Badge variant={location.is_active ? "default" : "secondary"}>
                            {location.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {location.address && (
                            <div className="flex items-center gap-1 text-sm">
                              <MapPin className="h-3 w-3" />
                              {location.address}
                              {location.city && `, ${location.city}`}
                              {location.state && `, ${location.state}`}
                            </div>
                          )}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleLocationAction("view", location)}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleLocationAction("edit", location)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Location
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleLocationAction("duplicate", location)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Duplicate Location
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleLocationAction("delete", location)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Location
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {location.phone && (
                        <div className="text-sm text-gray-600">
                          <strong>Phone:</strong> {location.phone}
                        </div>
                      )}
                      {location.email && (
                        <div className="text-sm text-gray-600">
                          <strong>Email:</strong> {location.email}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Users className="h-4 w-4" />
                          <span>{location.stats?.totalStaff || 0} staff</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Stethoscope className="h-4 w-4" />
                          <span>{location.stats?.totalTreatments || 0} treatments</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
