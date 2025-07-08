"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Sidebar } from "@/components/sidebar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
  Phone,
  Mail,
  Clock,
  ExternalLink,
} from "lucide-react"
import { getAllLocationStats, type LocationWithStats } from "@/lib/locations"
import { toast } from "sonner"

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [filteredLocations, setFilteredLocations] = useState<LocationWithStats[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")

  const fetchLocations = async () => {
    try {
      setIsLoading(true)
      const result = await getAllLocationStats()

      if (result.success && result.stats) {
        setLocations(result.stats.locations_with_stats)
        applyFilters(result.stats.locations_with_stats, searchTerm, filterStatus)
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

  const applyFilters = (locationList: LocationWithStats[], search: string, status: "all" | "active" | "inactive") => {
    let filtered = locationList

    // Apply status filter
    if (status !== "all") {
      filtered = filtered.filter((location) => {
        if (status === "active") return location.is_active
        if (status === "inactive") return !location.is_active
        return true
      })
    }

    // Apply search filter
    if (search.trim()) {
      filtered = filtered.filter(
        (location) =>
          location.name.toLowerCase().includes(search.toLowerCase()) ||
          location.address?.toLowerCase().includes(search.toLowerCase()) ||
          location.city?.toLowerCase().includes(search.toLowerCase()) ||
          location.slug.toLowerCase().includes(search.toLowerCase()) ||
          location.email?.toLowerCase().includes(search.toLowerCase()),
      )
    }

    setFilteredLocations(filtered)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchLocations()
    setIsRefreshing(false)
    toast.success("Locations refreshed")
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    applyFilters(locations, term, filterStatus)
  }

  const handleStatusFilter = (status: "all" | "active" | "inactive") => {
    setFilterStatus(status)
    applyFilters(locations, searchTerm, status)
  }

  const handleExport = () => {
    const csvContent = [
      ["Name", "Slug", "Address", "City", "State", "Phone", "Email", "Active", "Staff", "Treatments"].join(","),
      ...filteredLocations.map((location) =>
        [
          `"${location.name}"`,
          location.slug,
          `"${location.address || ""}"`,
          location.city || "",
          location.state || "",
          location.phone || "",
          location.email || "",
          location.is_active ? "Yes" : "No",
          location.total_staff || 0,
          location.total_treatments || 0,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `locations-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
    toast.success("Locations exported successfully")
  }

  const handleLocationAction = (action: string, location: LocationWithStats) => {
    switch (action) {
      case "view":
        window.open(`/locations/${location.slug}`, "_blank")
        break
      case "edit":
        toast.info(`Edit functionality for ${location.name} - Coming soon`)
        break
      case "duplicate":
        toast.info(`Duplicate functionality for ${location.name} - Coming soon`)
        break
      case "delete":
        if (window.confirm(`Are you sure you want to delete "${location.name}"?`)) {
          toast.info(`Delete functionality for ${location.name} - Coming soon`)
        }
        break
      default:
        break
    }
  }

  const formatAddress = (location: LocationWithStats) => {
    const parts = [location.address, location.city, location.state].filter(Boolean)
    return parts.join(", ")
  }

  const getLocationStatusColor = (location: LocationWithStats) => {
    if (!location.is_active) return "bg-gray-100 text-gray-600"
    const staffCount = location.total_staff || 0
    const treatmentCount = location.total_treatments || 0

    if (staffCount === 0 || treatmentCount === 0) return "bg-yellow-100 text-yellow-800"
    return "bg-green-100 text-green-800"
  }

  const getLocationStatusText = (location: LocationWithStats) => {
    if (!location.is_active) return "Inactive"
    const staffCount = location.total_staff || 0
    const treatmentCount = location.total_treatments || 0

    if (staffCount === 0 && treatmentCount === 0) return "Setup Needed"
    if (staffCount === 0) return "No Staff"
    if (treatmentCount === 0) return "No Treatments"
    return "Operational"
  }

  useEffect(() => {
    fetchLocations()
  }, [])

  const totalStats = {
    total: locations.length,
    active: locations.filter((l) => l.is_active).length,
    inactive: locations.filter((l) => !l.is_active).length,
    totalStaff: locations.reduce((sum, l) => sum + (l.total_staff || 0), 0),
    totalTreatments: locations.reduce((sum, l) => sum + (l.total_treatments || 0), 0),
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      {/* Main content with proper spacing to avoid sidebar overlap */}
      <div className="flex-1 flex flex-col overflow-hidden pl-64">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="h-6 w-6 text-blue-600" />
                Locations
              </h1>
              <p className="text-gray-600 mt-1">
                Manage your clinic locations • {totalStats.total} total • {totalStats.active} active •{" "}
                {totalStats.totalStaff} staff • {totalStats.totalTreatments} treatments
              </p>
            </div>
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <MoreVertical className="h-4 w-4 mr-2" />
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
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => toast.info("Bulk operations - Coming soon")}>
                    <Edit className="h-4 w-4 mr-2" />
                    Bulk Edit
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Location
              </Button>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search locations, addresses, emails..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={filterStatus === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => handleStatusFilter("all")}
              >
                All ({totalStats.total})
              </Button>
              <Button
                variant={filterStatus === "active" ? "default" : "outline"}
                size="sm"
                onClick={() => handleStatusFilter("active")}
              >
                Active ({totalStats.active})
              </Button>
              <Button
                variant={filterStatus === "inactive" ? "default" : "outline"}
                size="sm"
                onClick={() => handleStatusFilter("inactive")}
              >
                Inactive ({totalStats.inactive})
              </Button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {isLoading ? (
            <div className="bg-white rounded-lg shadow">
              <div className="animate-pulse">
                <div className="h-12 bg-gray-200 rounded-t-lg"></div>
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="border-t border-gray-200 p-4">
                    <div className="flex items-center space-x-4">
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/6"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/6"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/6"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : filteredLocations.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm || filterStatus !== "all" ? "No locations found" : "No locations yet"}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterStatus !== "all"
                  ? "Try adjusting your search terms or filters"
                  : "Get started by creating your first location"}
              </p>
              {!searchTerm && filterStatus === "all" && (
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Location
                </Button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Location</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-center">Staff</TableHead>
                    <TableHead className="text-center">Treatments</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLocations.map((location) => (
                    <TableRow key={location.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="flex flex-col">
                          <div className="font-semibold text-gray-900">{location.name}</div>
                          <div className="text-sm text-gray-500">/{location.slug}</div>
                          {location.timezone && (
                            <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                              <Clock className="h-3 w-3" />
                              {location.timezone.split("/")[1] || location.timezone}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          {formatAddress(location) && (
                            <div className="flex items-start gap-2 text-sm text-gray-600">
                              <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                              <span>{formatAddress(location)}</span>
                            </div>
                          )}
                          {location.zip_code && <div className="text-sm text-gray-500 ml-6">{location.zip_code}</div>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col space-y-1">
                          {location.phone && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone className="h-3 w-3 flex-shrink-0" />
                              <span>{location.phone}</span>
                            </div>
                          )}
                          {location.email && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Mail className="h-3 w-3 flex-shrink-0" />
                              <span className="truncate max-w-[150px]">{location.email}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-1 text-sm font-medium text-gray-900">
                            <Users className="h-4 w-4 text-blue-600" />
                            {location.total_staff || 0}
                          </div>
                          <div className="text-xs text-gray-500">{location.active_staff || 0} active</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-1 text-sm font-medium text-gray-900">
                            <Stethoscope className="h-4 w-4 text-green-600" />
                            {location.total_treatments || 0}
                          </div>
                          <div className="text-xs text-gray-500">{location.active_treatments || 0} active</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`text-xs ${getLocationStatusColor(location)}`} variant="secondary">
                          {getLocationStatusText(location)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => window.open(`/locations/${location.slug}/treatments`, "_blank")}
                            title="Manage Treatments"
                          >
                            <Stethoscope className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => handleLocationAction("view", location)}
                            title="View Details"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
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
                                Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleLocationAction("delete", location)}
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
