"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Calendar, Clock, Plus, Search, Filter, User, MapPin } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { useState } from "react"

export default function AppointmentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("")

  const appointments = [
    {
      id: 1,
      client: "Sarah Johnson",
      treatment: "Facial Treatment",
      time: "9:00 AM",
      duration: "60 min",
      status: "confirmed",
      aesthetician: "Dr. Smith",
      price: 150,
      notes: "First time client, sensitive skin",
    },
    {
      id: 2,
      client: "Michael Brown",
      treatment: "Consultation",
      time: "11:30 AM",
      duration: "30 min",
      status: "pending",
      aesthetician: "Dr. Johnson",
      price: 75,
      notes: "Interested in laser treatment",
    },
    {
      id: 3,
      client: "Emma Davis",
      treatment: "Laser Treatment",
      time: "2:00 PM",
      duration: "45 min",
      status: "confirmed",
      aesthetician: "Dr. Smith",
      price: 200,
      notes: "Session 2 of 4",
    },
    {
      id: 4,
      client: "James Wilson",
      treatment: "Chemical Peel",
      time: "3:30 PM",
      duration: "90 min",
      status: "in-progress",
      aesthetician: "Dr. Johnson",
      price: 180,
      notes: "Medium depth peel",
    },
    {
      id: 5,
      client: "Lisa Chen",
      treatment: "Microneedling",
      time: "5:00 PM",
      duration: "75 min",
      status: "confirmed",
      aesthetician: "Dr. Smith",
      price: 220,
      notes: "Follow-up appointment",
    },
  ]

  const filteredAppointments = appointments.filter((appointment) => {
    const matchesSearch =
      appointment.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
      appointment.treatment.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = !filterStatus || appointment.status === filterStatus
    return matchesSearch && matchesStatus
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return (
          <Badge variant="default" className="text-xs">
            Confirmed
          </Badge>
        )
      case "pending":
        return (
          <Badge variant="secondary" className="text-xs">
            Pending
          </Badge>
        )
      case "completed":
        return (
          <Badge variant="outline" className="text-xs">
            Completed
          </Badge>
        )
      case "in-progress":
        return <Badge className="text-xs bg-blue-100 text-blue-800">In Progress</Badge>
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
      case "confirmed":
        return "border-l-green-500"
      case "pending":
        return "border-l-yellow-500"
      case "in-progress":
        return "border-l-blue-500"
      case "completed":
        return "border-l-gray-500"
      case "cancelled":
        return "border-l-red-500"
      default:
        return "border-l-gray-300"
    }
  }

  return (
    <DashboardLayout currentPath="/appointments">
      <div className="space-y-4 md:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl lg:text-3xl">Appointments</h1>
            <p className="text-sm text-gray-600 md:text-base">Manage and schedule appointments</p>
          </div>
          <Button className="touch-target">
            <Plus className="h-4 w-4 mr-2" />
            New Appointment
          </Button>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search appointments..."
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
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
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
              <p className="text-lg font-bold text-gray-900 md:text-2xl">{appointments.length}</p>
              <p className="text-xs text-gray-600 md:text-sm">Today's Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-green-600 md:text-2xl">
                {appointments.filter((a) => a.status === "confirmed").length}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Confirmed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-blue-600 md:text-2xl">
                ${appointments.reduce((sum, a) => sum + a.price, 0).toLocaleString()}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Revenue</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-purple-600 md:text-2xl">
                {appointments.filter((a) => a.status === "pending").length}
              </p>
              <p className="text-xs text-gray-600 md:text-sm">Pending</p>
            </CardContent>
          </Card>
        </div>

        {/* Appointments List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base md:text-lg">
              <Calendar className="h-4 w-4 md:h-5 md:w-5" />
              Today's Schedule ({filteredAppointments.length})
            </CardTitle>
            <CardDescription className="text-sm">Appointments scheduled for today</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mobile Timeline Layout */}
            <div className="space-y-4 md:hidden">
              {filteredAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className={`p-4 border-l-4 rounded-lg bg-white shadow-sm touch-manipulation ${getStatusColor(appointment.status)}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-gray-500 shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">{appointment.time}</p>
                        <p className="text-xs text-gray-500">{appointment.duration}</p>
                      </div>
                    </div>
                    {getStatusBadge(appointment.status)}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <User className="h-3 w-3 text-gray-400" />
                      <p className="font-medium text-sm">{appointment.client}</p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <MapPin className="h-3 w-3 text-gray-400" />
                      <p className="text-sm text-gray-600">{appointment.treatment}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t text-xs">
                      <div>
                        <p className="text-gray-500">Aesthetician</p>
                        <p className="font-medium">{appointment.aesthetician}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Price</p>
                        <p className="font-medium">${appointment.price}</p>
                      </div>
                    </div>

                    {appointment.notes && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-xs text-gray-500">Notes</p>
                        <p className="text-xs text-gray-700 line-clamp-2">{appointment.notes}</p>
                      </div>
                    )}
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
                      <th className="text-left p-3 font-medium text-sm">Time</th>
                      <th className="text-left p-3 font-medium text-sm">Client</th>
                      <th className="text-left p-3 font-medium text-sm">Treatment</th>
                      <th className="text-left p-3 font-medium text-sm">Aesthetician</th>
                      <th className="text-left p-3 font-medium text-sm">Duration</th>
                      <th className="text-left p-3 font-medium text-sm">Price</th>
                      <th className="text-left p-3 font-medium text-sm">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appointment) => (
                      <tr key={appointment.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div className="flex items-center space-x-2">
                            <Clock className="h-4 w-4 text-gray-500" />
                            <div>
                              <p className="font-medium text-sm">{appointment.time}</p>
                              <p className="text-xs text-gray-500">{appointment.duration}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-sm">{appointment.client}</p>
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{appointment.treatment}</p>
                          {appointment.notes && (
                            <p className="text-xs text-gray-500 truncate max-w-[200px]">{appointment.notes}</p>
                          )}
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{appointment.aesthetician}</p>
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{appointment.duration}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-medium text-sm">${appointment.price}</p>
                        </td>
                        <td className="p-3">{getStatusBadge(appointment.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredAppointments.length === 0 && (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No appointments found</p>
                <p className="text-sm text-gray-400 mt-2">Try adjusting your search or filters</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
