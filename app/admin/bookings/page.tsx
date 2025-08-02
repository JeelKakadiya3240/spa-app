"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CalendarIcon,
  Search,
  Filter,
  MoreHorizontal,
  Eye,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Wrench,
  Loader2,
  Plus,
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface Booking {
  id: string
  title: string
  description: string
  booking_type: string
  status: string
  start_time: string
  end_time: string
  created_at: string
  rooms: {
    id: string
    name: string
    capacity: number
    room_types: {
      id: string
      name: string
      color: string
      icon: string
    }
    locations: {
      id: string
      name: string
      address: string
    }
  } | null
  client_profiles: {
    id: string
    first_name: string
    last_name: string
    email: string
    phone: string
  } | null
  user_profiles: {
    id: string
    first_name: string
    last_name: string
    email: string
  } | null
  equipment_bookings: Array<{
    id: string
    quantity_reserved: number
    status: string
    equipment: {
      id: string
      name: string
      description: string
    }
  }>
}

interface Location {
  id: string
  name: string
}

export default function BookingsManagement() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  // Filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState("all")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [startDate, setStartDate] = useState<Date>()
  const [endDate, setEndDate] = useState<Date>()

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalBookings, setTotalBookings] = useState(0)
  const itemsPerPage = 10

  useEffect(() => {
    loadBookings()
    loadLocations()
  }, [currentPage, searchTerm, selectedLocation, selectedStatus, startDate, endDate])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()
      setLocations(data.locations || data || [])
    } catch (error) {
      console.error("Error loading locations:", error)
    }
  }

  const loadBookings = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
      })

      if (searchTerm) params.append("search", searchTerm)
      if (selectedLocation !== "all") params.append("location_id", selectedLocation)
      if (selectedStatus !== "all") params.append("status", selectedStatus)
      if (startDate) params.append("start_date", format(startDate, "yyyy-MM-dd"))
      if (endDate) params.append("end_date", format(endDate, "yyyy-MM-dd"))

      const response = await fetch(`/api/room-bookings?${params}`)
      const result = await response.json()

      if (response.ok) {
        setBookings(result.data || [])
        setTotalPages(result.pagination?.totalPages || 1)
        setTotalBookings(result.pagination?.total || 0)
      } else {
        console.error("API Error:", result.error)
        toast.error(result.error || "Failed to load bookings")
      }
    } catch (error) {
      console.error("Error loading bookings:", error)
      toast.error("Failed to load bookings")
    } finally {
      setLoading(false)
    }
  }

  const updateBookingStatus = async (bookingId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/room-bookings/${bookingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (response.ok) {
        toast.success(`Booking ${newStatus} successfully`)
        loadBookings()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to update booking status")
      }
    } catch (error) {
      console.error("Error updating booking status:", error)
      toast.error("Failed to update booking status")
    }
  }

  const deleteBooking = async (bookingId: string) => {
    if (!confirm("Are you sure you want to delete this booking?")) return

    try {
      const response = await fetch(`/api/room-bookings/${bookingId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Booking deleted successfully")
        loadBookings()
      } else {
        const error = await response.json()
        toast.error(error.error || "Failed to delete booking")
      }
    } catch (error) {
      console.error("Error deleting booking:", error)
      toast.error("Failed to delete booking")
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      confirmed: { color: "bg-blue-100 text-blue-800", label: "Confirmed" },
      completed: { color: "bg-green-100 text-green-800", label: "Completed" },
      cancelled: { color: "bg-red-100 text-red-800", label: "Cancelled" },
      no_show: { color: "bg-yellow-100 text-yellow-800", label: "No Show" },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.confirmed

    return <Badge className={config.color}>{config.label}</Badge>
  }

  const getBookingTypeBadge = (type: string) => {
    const typeConfig = {
      appointment: { color: "bg-purple-100 text-purple-800", label: "Appointment" },
      maintenance: { color: "bg-orange-100 text-orange-800", label: "Maintenance" },
      blocked: { color: "bg-gray-100 text-gray-800", label: "Blocked" },
    }

    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.appointment

    return (
      <Badge variant="outline" className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedLocation("all")
    setSelectedStatus("all")
    setStartDate(undefined)
    setEndDate(undefined)
    setCurrentPage(1)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Booking Management</h1>
          <p className="text-gray-600">Manage room bookings and appointments</p>
        </div>
        <Button onClick={() => (window.location.href = "/enhanced-booking")}>
          <Plus className="mr-2 h-4 w-4" />
          New Booking
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search bookings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Location</Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger>
                  <SelectValue placeholder="All locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no_show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Date Range</Label>
              <div className="flex space-x-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <CalendarIcon className="h-4 w-4" />
                      {startDate ? format(startDate, "MMM dd") : "Start"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <CalendarIcon className="h-4 w-4" />
                      {endDate ? format(endDate, "MMM dd") : "End"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <p className="text-sm text-gray-600">
              Showing {bookings.length} of {totalBookings} bookings
            </p>
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bookings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Bookings</CardTitle>
          <CardDescription>{totalBookings} total bookings found</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading bookings...</span>
            </div>
          ) : bookings.length === 0 ? (
            <Alert>
              <AlertDescription>No bookings found matching your criteria.</AlertDescription>
            </Alert>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking Details</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Room & Location</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium">{booking.title}</p>
                          {getBookingTypeBadge(booking.booking_type)}
                          {booking.description && (
                            <p className="text-sm text-gray-500 truncate max-w-xs">{booking.description}</p>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {booking.client_profiles ? (
                          <div className="space-y-1">
                            <p className="font-medium">
                              {booking.client_profiles.first_name} {booking.client_profiles.last_name}
                            </p>
                            <p className="text-sm text-gray-500">{booking.client_profiles.email}</p>
                          </div>
                        ) : (
                          <span className="text-gray-400">No client assigned</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {booking.rooms ? (
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <Badge
                                style={{ backgroundColor: booking.rooms.room_types?.color || "#3B82F6" }}
                                className="text-white text-xs"
                              >
                                {booking.rooms.room_types?.name || "Room"}
                              </Badge>
                            </div>
                            <p className="font-medium">{booking.rooms.name}</p>
                            <p className="text-sm text-gray-500">Capacity: {booking.rooms.capacity}</p>
                            <div className="flex items-center space-x-1 text-sm text-gray-500">
                              <MapPin className="h-3 w-3" />
                              <span>{booking.rooms.locations?.name}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">No room assigned</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium">{format(new Date(booking.start_time), "MMM dd, yyyy")}</p>
                          <div className="flex items-center space-x-1 text-sm text-gray-500">
                            <Clock className="h-3 w-3" />
                            <span>
                              {format(new Date(booking.start_time), "HH:mm")} -
                              {format(new Date(booking.end_time), "HH:mm")}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>{getStatusBadge(booking.status)}</TableCell>

                      <TableCell>
                        {booking.equipment_bookings.length > 0 ? (
                          <div className="space-y-1">
                            {booking.equipment_bookings.slice(0, 2).map((eq) => (
                              <div key={eq.id} className="flex items-center space-x-1 text-sm">
                                <Wrench className="h-3 w-3 text-gray-400" />
                                <span>{eq.equipment.name}</span>
                                <Badge variant="secondary" className="text-xs">
                                  {eq.quantity_reserved}
                                </Badge>
                              </div>
                            ))}
                            {booking.equipment_bookings.length > 2 && (
                              <p className="text-xs text-gray-500">+{booking.equipment_bookings.length - 2} more</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">No equipment</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedBooking(booking)
                                setShowDetails(true)
                              }}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>

                            {booking.status === "confirmed" && (
                              <DropdownMenuItem onClick={() => updateBookingStatus(booking.id, "completed")}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Mark Complete
                              </DropdownMenuItem>
                            )}

                            {booking.status !== "cancelled" && (
                              <DropdownMenuItem
                                onClick={() => updateBookingStatus(booking.id, "cancelled")}
                                className="text-red-600"
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                Cancel
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem onClick={() => deleteBooking(booking.id)} className="text-red-600">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Booking Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Booking Details</DialogTitle>
            <DialogDescription>Complete information for this booking</DialogDescription>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Title</Label>
                  <p className="font-medium">{selectedBooking.title}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Type</Label>
                  <div className="mt-1">{getBookingTypeBadge(selectedBooking.booking_type)}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedBooking.status)}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Created</Label>
                  <p>{format(new Date(selectedBooking.created_at), "PPp")}</p>
                </div>
              </div>

              {selectedBooking.description && (
                <div>
                  <Label className="text-sm font-medium text-gray-500">Description</Label>
                  <p className="mt-1">{selectedBooking.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Client</Label>
                  {selectedBooking.client_profiles ? (
                    <div className="mt-1">
                      <p className="font-medium">
                        {selectedBooking.client_profiles.first_name} {selectedBooking.client_profiles.last_name}
                      </p>
                      <p className="text-sm text-gray-500">{selectedBooking.client_profiles.email}</p>
                      {selectedBooking.client_profiles.phone && (
                        <p className="text-sm text-gray-500">{selectedBooking.client_profiles.phone}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-400">No client assigned</p>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-500">Staff</Label>
                  {selectedBooking.user_profiles ? (
                    <div className="mt-1">
                      <p className="font-medium">
                        {selectedBooking.user_profiles.first_name} {selectedBooking.user_profiles.last_name}
                      </p>
                      <p className="text-sm text-gray-500">{selectedBooking.user_profiles.email}</p>
                    </div>
                  ) : (
                    <p className="text-gray-400">No staff assigned</p>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Room & Location</Label>
                {selectedBooking.rooms ? (
                  <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge
                        style={{ backgroundColor: selectedBooking.rooms.room_types?.color || "#3B82F6" }}
                        className="text-white"
                      >
                        {selectedBooking.rooms.room_types?.name || "Room"}
                      </Badge>
                      <span className="font-medium">{selectedBooking.rooms.name}</span>
                      <span className="text-sm text-gray-500">Capacity: {selectedBooking.rooms.capacity}</span>
                    </div>
                    <div className="flex items-center space-x-1 text-sm text-gray-600">
                      <MapPin className="h-3 w-3" />
                      <span>{selectedBooking.rooms.locations?.name}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-400">No room assigned</p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-500">Date & Time</Label>
                <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium">{format(new Date(selectedBooking.start_time), "EEEE, MMMM dd, yyyy")}</p>
                  <div className="flex items-center space-x-1 text-sm text-gray-600">
                    <Clock className="h-3 w-3" />
                    <span>
                      {format(new Date(selectedBooking.start_time), "HH:mm")} -
                      {format(new Date(selectedBooking.end_time), "HH:mm")}
                    </span>
                  </div>
                </div>
              </div>

              {selectedBooking.equipment_bookings.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-500">Equipment</Label>
                  <div className="mt-1 space-y-2">
                    {selectedBooking.equipment_bookings.map((eq) => (
                      <div key={eq.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          <Wrench className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="font-medium">{eq.equipment.name}</p>
                            <p className="text-sm text-gray-500">{eq.equipment.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary">Qty: {eq.quantity_reserved}</Badge>
                          <Badge variant={eq.status === "reserved" ? "default" : "outline"} className="capitalize">
                            {eq.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
