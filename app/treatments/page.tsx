"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Stethoscope, Plus, Clock, User, Search, Filter, Calendar, DollarSign } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { useState } from "react"

export default function TreatmentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("")

  const treatments = [
    {
      id: 1,
      client: "Sarah Johnson",
      treatment: "Facial Treatment",
      category: "Skincare",
      date: "2024-01-15",
      status: "completed",
      notes: "Client responded well to treatment",
      nextAppointment: "2024-02-15",
      price: 150,
      duration: "60 min",
      aesthetician: "Dr. Smith",
    },
    {
      id: 2,
      client: "Michael Brown",
      treatment: "Laser Hair Removal",
      category: "Laser Treatments",
      date: "2024-01-14",
      status: "in-progress",
      notes: "Session 3 of 6 completed",
      nextAppointment: "2024-02-14",
      price: 200,
      duration: "45 min",
      aesthetician: "Dr. Johnson",
    },
    {
      id: 3,
      client: "Emma Davis",
      treatment: "Chemical Peel",
      category: "Advanced Skincare",
      date: "2024-01-12",
      status: "scheduled",
      notes: "First session scheduled",
      nextAppointment: "2024-01-20",
      price: 180,
      duration: "90 min",
      aesthetician: "Dr. Smith",
    },
    {
      id: 4,
      client: "James Wilson",
      treatment: "Microneedling",
      category: "Rejuvenation",
      date: "2024-01-18",
      status: "completed",
      notes: "Excellent results, client very satisfied",
      nextAppointment: "2024-02-18",
      price: 220,
      duration: "75 min",
      aesthetician: "Dr. Johnson",
    },
    {
      id: 5,
      client: "Lisa Chen",
      treatment: "Consultation",
      category: "Assessment",
      date: "2024-01-16",
      status: "completed",
      notes: "Discussed treatment plan for acne scarring",
      nextAppointment: "2024-01-25",
      price: 75,
      duration: "30 min",
      aesthetician: "Dr. Smith",
    },
  ]

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.treatment.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.category.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = !filterStatus || treatment.status === filterStatus
    return matchesSearch && matchesStatus
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="default" className="text-xs">
            Completed
          </Badge>
        )
      case "in-progress":
        return (
          <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
            In Progress
          </Badge>
        )
      case "scheduled":
        return (
          <Badge variant="outline" className="text-xs">
            Scheduled
          </Badge>
        )
      case "cancelled":
        return (
          <Badge variant="destructive" className="text-xs">
            Cancelled
          </Badge>
        )
      default:
        return (
          <Badge variant="secondary" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "border-l-green-500"
      case "in-progress":
        return "border-l-blue-500"
      case "scheduled":
        return "border-l-yellow-500"
      case "cancelled":
        return "border-l-red-500"
      default:
        return "border-l-gray-300"
    }
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      Skincare: "bg-green-100 text-green-800",
      "Laser Treatments": "bg-red-100 text-red-800",
      "Advanced Skincare": "bg-purple-100 text-purple-800",
      Rejuvenation: "bg-blue-100 text-blue-800",
      Assessment: "bg-gray-100 text-gray-800",
    }
    return colors[category as keyof typeof colors] || "bg-gray-100 text-gray-800"
  }

  return (
    <DashboardLayout currentPath="/treatments">
      <div className="space-responsive animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-responsive-xl font-bold text-gray-900">Treatments</h1>
            <p className="text-responsive-sm text-gray-600 mt-1">Manage active treatments and sessions</p>
          </div>
          <Button className="touch-target btn-responsive">
            <Plus className="h-4 w-4 mr-2" />
            New Treatment Plan
          </Button>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6 animate-slide-up">
          <CardContent className="card-responsive">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search treatments, clients, or categories..."
                  className="pl-10 touch-target"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm touch-target bg-white"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="in-progress">In Progress</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <Button variant="outline" size="sm" className="touch-target bg-transparent">
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid-responsive-4 gap-responsive mb-6 md:mb-8">
          <Card className="animate-slide-up">
            <CardContent className="card-responsive text-center">
              <div className="flex items-center justify-center mb-2">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Stethoscope className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <p className="text-responsive-lg font-bold text-gray-900">{treatments.length}</p>
              <p className="text-responsive-xs text-gray-600">Total Treatments</p>
            </CardContent>
          </Card>
          <Card className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <CardContent className="card-responsive text-center">
              <div className="flex items-center justify-center mb-2">
                <div className="p-2 bg-green-100 rounded-full">
                  <User className="h-5 w-5 text-green-600" />
                </div>
              </div>
              <p className="text-responsive-lg font-bold text-green-600">
                {treatments.filter((t) => t.status === "completed").length}
              </p>
              <p className="text-responsive-xs text-gray-600">Completed</p>
            </CardContent>
          </Card>
          <Card className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <CardContent className="card-responsive text-center">
              <div className="flex items-center justify-center mb-2">
                <div className="p-2 bg-blue-100 rounded-full">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <p className="text-responsive-lg font-bold text-blue-600">
                {treatments.filter((t) => t.status === "in-progress").length}
              </p>
              <p className="text-responsive-xs text-gray-600">In Progress</p>
            </CardContent>
          </Card>
          <Card className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
            <CardContent className="card-responsive text-center">
              <div className="flex items-center justify-center mb-2">
                <div className="p-2 bg-purple-100 rounded-full">
                  <DollarSign className="h-5 w-5 text-purple-600" />
                </div>
              </div>
              <p className="text-responsive-lg font-bold text-purple-600">
                ${treatments.reduce((sum, t) => sum + t.price, 0).toLocaleString()}
              </p>
              <p className="text-responsive-xs text-gray-600">Total Value</p>
            </CardContent>
          </Card>
        </div>

        {/* Treatments List */}
        <Card className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
          <CardHeader className="card-responsive pb-3">
            <CardTitle className="text-responsive-base flex items-center gap-2">
              <Stethoscope className="h-4 w-4 md:h-5 md:w-5" />
              Active Treatments ({filteredTreatments.length})
            </CardTitle>
            <CardDescription className="text-responsive-xs">Current treatment plans and sessions</CardDescription>
          </CardHeader>
          <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
            {/* Mobile Card Layout */}
            <div className="mobile-card-layout space-y-4">
              {filteredTreatments.map((treatment) => (
                <div
                  key={treatment.id}
                  className={`p-4 border-l-4 rounded-lg bg-white shadow-sm touch-manipulation ${getStatusColor(treatment.status)}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-sm truncate">{treatment.client}</h3>
                        {getStatusBadge(treatment.status)}
                      </div>
                      <p className="text-sm text-gray-900 font-medium">{treatment.treatment}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className={`text-xs ${getCategoryColor(treatment.category)}`}>
                          {treatment.category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs mb-3">
                    <div>
                      <p className="text-gray-500">Date</p>
                      <p className="font-medium">{new Date(treatment.date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Duration</p>
                      <p className="font-medium">{treatment.duration}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Price</p>
                      <p className="font-medium">${treatment.price}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Aesthetician</p>
                      <p className="font-medium">{treatment.aesthetician}</p>
                    </div>
                  </div>

                  {treatment.notes && (
                    <div className="mb-3 pt-3 border-t">
                      <p className="text-xs text-gray-500 mb-1">Notes</p>
                      <p className="text-xs text-gray-700 line-clamp-2">{treatment.notes}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="flex items-center text-xs text-gray-500">
                      <Calendar className="h-3 w-3 mr-1" />
                      <span>Next: {new Date(treatment.nextAppointment).toLocaleDateString()}</span>
                    </div>
                    <Button variant="outline" size="sm" className="touch-target bg-transparent">
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="table-mobile-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium text-sm">Client & Treatment</th>
                      <th className="text-left p-3 font-medium text-sm">Category</th>
                      <th className="text-left p-3 font-medium text-sm">Date & Duration</th>
                      <th className="text-left p-3 font-medium text-sm">Aesthetician</th>
                      <th className="text-left p-3 font-medium text-sm">Price</th>
                      <th className="text-left p-3 font-medium text-sm">Status</th>
                      <th className="text-left p-3 font-medium text-sm">Next Appointment</th>
                      <th className="text-left p-3 font-medium text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTreatments.map((treatment) => (
                      <tr key={treatment.id} className="border-b hover:bg-gray-50 transition-colors">
                        <td className="p-3">
                          <div>
                            <p className="font-medium text-sm">{treatment.client}</p>
                            <p className="text-sm text-gray-600">{treatment.treatment}</p>
                            {treatment.notes && (
                              <p className="text-xs text-gray-500 truncate max-w-[200px] mt-1">{treatment.notes}</p>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className={`text-xs ${getCategoryColor(treatment.category)}`}>
                            {treatment.category}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <div>
                            <p className="text-sm">{new Date(treatment.date).toLocaleDateString()}</p>
                            <p className="text-xs text-gray-500">{treatment.duration}</p>
                          </div>
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{treatment.aesthetician}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-sm">${treatment.price}</p>
                        </td>
                        <td className="p-3">{getStatusBadge(treatment.status)}</td>
                        <td className="p-3">
                          <div className="flex items-center text-xs text-gray-500">
                            <Calendar className="h-3 w-3 mr-1" />
                            <span>{new Date(treatment.nextAppointment).toLocaleDateString()}</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <Button variant="outline" size="sm" className="touch-target bg-transparent">
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredTreatments.length === 0 && (
              <div className="text-center py-8">
                <Stethoscope className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No treatments found</p>
                <p className="text-sm text-gray-400 mt-2">Try adjusting your search or filters</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
