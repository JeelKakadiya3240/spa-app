"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Users, Search, Plus, Phone, Mail, MoreHorizontal, Filter, MapPin } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { useState, useEffect } from "react"
import { getCurrentUserWithProfile } from "@/lib/user"

export default function ClientsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadUser() {
      try {
        const result = await getCurrentUserWithProfile()
        if (result.success && result.profile) {
          setCurrentUser(result.profile)
        }
      } catch (error) {
        console.error("Error loading user:", error)
      } finally {
        setLoading(false)
      }
    }

    loadUser()
  }, [])

  // Sample clients data - in real app, this would be filtered by location from API
  const allClients = [
    {
      id: 1,
      name: "Sarah Johnson",
      email: "sarah.johnson@email.com",
      phone: "(555) 123-4567",
      lastVisit: "2024-01-15",
      status: "active",
      treatments: 12,
      totalSpent: 2450,
      locationId: "loc1", // Downtown location
      locationName: "Downtown Spa",
    },
    {
      id: 2,
      name: "Michael Brown",
      email: "michael.brown@email.com",
      phone: "(555) 234-5678",
      lastVisit: "2024-01-10",
      status: "active",
      treatments: 8,
      totalSpent: 1680,
      locationId: "loc2", // Uptown location
      locationName: "Uptown Wellness",
    },
    {
      id: 3,
      name: "Emma Davis",
      email: "emma.davis@email.com",
      phone: "(555) 345-6789",
      lastVisit: "2023-12-20",
      status: "inactive",
      treatments: 3,
      totalSpent: 420,
      locationId: "loc1", // Downtown location
      locationName: "Downtown Spa",
    },
    {
      id: 4,
      name: "James Wilson",
      email: "james.wilson@email.com",
      phone: "(555) 456-7890",
      lastVisit: "2024-01-18",
      status: "active",
      treatments: 15,
      totalSpent: 3200,
      locationId: "loc3", // Westside location
      locationName: "Westside Retreat",
    },
    {
      id: 5,
      name: "Lisa Chen",
      email: "lisa.chen@email.com",
      phone: "(555) 567-8901",
      lastVisit: "2024-01-12",
      status: "active",
      treatments: 6,
      totalSpent: 890,
      locationId: "loc2", // Uptown location
      locationName: "Uptown Wellness",
    },
  ]

  // Filter clients based on user's location access
  const getFilteredClients = () => {
    if (!currentUser) return []

    let clients = allClients

    // If user is not admin and doesn't have view_all_locations, filter by assigned locations
    if (currentUser.role !== "admin" && !currentUser.view_all_locations) {
      if (currentUser.location_ids && currentUser.location_ids.length > 0) {
        clients = clients.filter((client) => currentUser.location_ids.includes(client.locationId))
      } else {
        // User has no location assignments, show no clients
        clients = []
      }
    }

    // Apply search and status filters
    return clients.filter((client) => {
      const matchesSearch =
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = !filterStatus || client.status === filterStatus
      return matchesSearch && matchesStatus
    })
  }

  const filteredClients = getFilteredClients()

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="text-xs">
            Active
          </Badge>
        )
      case "inactive":
        return (
          <Badge variant="secondary" className="text-xs">
            Inactive
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="mt-2 text-sm text-muted-foreground">Loading clients...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 md:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl lg:text-3xl">Client Management</h1>
            <p className="text-sm text-gray-600 md:text-base">
              {currentUser?.role === "admin" || currentUser?.view_all_locations
                ? "Manage your client database across all locations"
                : "Manage clients for your assigned locations"}
            </p>
            {currentUser?.role !== "admin" && !currentUser?.view_all_locations && (
              <div className="flex items-center gap-2 mt-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-500">Showing clients from your assigned locations only</span>
              </div>
            )}
          </div>
          <Button className="touch-target">
            <Plus className="h-4 w-4 mr-2" />
            Add New Client
          </Button>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search clients..."
                  className="pl-10 touch-target"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm touch-target"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <Button variant="outline" size="sm" className="touch-target bg-transparent">
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-gray-900 md:text-2xl">{filteredClients.length}</p>
              <p className="text-xs text-gray-600 md:text-sm">Total Clients</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-green-600 md:text-2xl">
                {filteredClients.filter((c) => c.status === "active").length}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Active</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-blue-600 md:text-2xl">
                ${filteredClients.reduce((sum, c) => sum + c.totalSpent, 0).toLocaleString()}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Total Revenue</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-purple-600 md:text-2xl">
                {filteredClients.length > 0
                  ? Math.round(filteredClients.reduce((sum, c) => sum + c.totalSpent, 0) / filteredClients.length)
                  : 0}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Avg. Value</p>
            </CardContent>
          </Card>
        </div>

        {/* Clients List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base md:text-lg">
              <Users className="h-4 w-4 md:h-5 md:w-5" />
              Clients ({filteredClients.length})
            </CardTitle>
            <CardDescription className="text-sm">
              {currentUser?.role === "admin" || currentUser?.view_all_locations
                ? "Complete list of clients across all locations"
                : "Clients from your assigned locations"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mobile Card Layout */}
            <div className="space-y-3 md:hidden">
              {filteredClients.map((client) => (
                <div key={client.id} className="p-4 border rounded-lg touch-manipulation">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center shrink-0">
                        <span className="text-gray-600 font-medium text-sm">
                          {client.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-sm truncate">{client.name}</p>
                          {getStatusBadge(client.status)}
                        </div>
                        <p className="text-xs text-gray-600 truncate">{client.email}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3 text-gray-400" />
                          <p className="text-xs text-gray-500">{client.locationName}</p>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="shrink-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-gray-500">Treatments</p>
                      <p className="font-medium">{client.treatments}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Total Spent</p>
                      <p className="font-medium">${client.totalSpent.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Last Visit</p>
                      <p className="font-medium">{new Date(client.lastVisit).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Phone</p>
                      <p className="font-medium truncate">{client.phone}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium text-sm">Client</th>
                      <th className="text-left p-3 font-medium text-sm">Contact</th>
                      <th className="text-left p-3 font-medium text-sm">Location</th>
                      <th className="text-left p-3 font-medium text-sm">Treatments</th>
                      <th className="text-left p-3 font-medium text-sm">Total Spent</th>
                      <th className="text-left p-3 font-medium text-sm">Last Visit</th>
                      <th className="text-left p-3 font-medium text-sm">Status</th>
                      <th className="text-left p-3 font-medium text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClients.map((client) => (
                      <tr key={client.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                              <span className="text-gray-600 font-medium text-xs">
                                {client.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-sm">{client.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-1 text-xs text-gray-600">
                              <Mail className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">{client.email}</span>
                            </div>
                            <div className="flex items-center space-x-1 text-xs text-gray-600">
                              <Phone className="h-3 w-3" />
                              <span>{client.phone}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-1">
                            <MapPin className="h-3 w-3 text-gray-400" />
                            <span className="text-sm text-gray-600">{client.locationName}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-sm">{client.treatments}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-sm">${client.totalSpent.toLocaleString()}</p>
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{new Date(client.lastVisit).toLocaleDateString()}</p>
                        </td>
                        <td className="p-3">{getStatusBadge(client.status)}</td>
                        <td className="p-3">
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredClients.length === 0 && (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No clients found</p>
                <p className="text-sm text-gray-400 mt-2">
                  {currentUser?.role !== "admin" && !currentUser?.view_all_locations
                    ? "No clients found for your assigned locations"
                    : "Try adjusting your search or filters"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
