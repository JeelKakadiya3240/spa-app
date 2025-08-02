"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CalendarIcon,
  Clock,
  MapPin,
  User,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Loader2,
  Search,
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface RoomBooking {
  id: string
  room_id?: string
  client_id?: string
  staff_id?: string
  title: string
  description?: string
  start_time: string
  end_time: string
  booking_type: string
  status: string
  notes?: string
  created_at: string
  rooms?: {
    id: string
    name: string
    room_type?: string
    capacity?: number
  }
  client_profiles?: {
    id: string
    first_name: string
    last_name: string
    full_name: string
    email: string
  }
}

interface Room {
  id: string
  name: string
  room_type?: string
  capacity?: number
  is_active: boolean
}

interface Client {
  id: string
  first_name: string
  last_name: string
  full_name: string
  email: string
  phone: string
}

export default function RoomBookingManagement() {
  const [bookings, setBookings] = useState<RoomBooking[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [roomFilter, setRoomFilter] = useState("all")

  // Form states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<RoomBooking | null>(null)
  const [formData, setFormData] = useState({
    room_id: "",
    client_id: "",
    staff_id: "",
    title: "",
    description: "",
    start_time: "",
    end_time: "",
    booking_type: "appointment",
    status: "scheduled",
    notes: "",
  })

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    loadBookings()
  }, [selectedDate, statusFilter, roomFilter])

  const loadInitialData = async () => {
    try {
      const [roomsRes, clientsRes] = await Promise.all([
        fetch("/api/rooms?active=true"),
        fetch("/api/clients?active=true"),
      ])

      const [roomsData, clientsData] = await Promise.all([roomsRes.json(), clientsRes.json()])

      setRooms(roomsData.rooms || roomsData || [])
      setClients(clientsData.clients || clientsData || [])
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast.error("Failed to load initial data")
    }
  }

  const loadBookings = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()

      if (selectedDate) {
        const startDate = format(selectedDate, "yyyy-MM-dd")
        const endDate = format(new Date(selectedDate.getTime() + 24 * 60 * 60 * 1000), "yyyy-MM-dd")
        params.append("start_date", startDate)
        params.append("end_date", endDate)
      }

      if (statusFilter !== "all") {
        params.append("status", statusFilter)
      }

      if (roomFilter !== "all") {
        params.append("room_id", roomFilter)
      }

      const response = await fetch(`/api/room-bookings?${params.toString()}`)
      const data = await response.json()

      if (response.ok) {
        setBookings(data.bookings || [])
      } else {
        toast.error(data.error || "Failed to load bookings")
      }
    } catch (error) {
      console.error("Error loading bookings:", error)
      toast.error("Failed to load bookings")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title || !formData.start_time || !formData.end_time) {
      toast.error("Please fill in all required fields")
      return
    }

    setSubmitting(true)
    try {
      const url = editingBooking ? `/api/room-bookings/${editingBooking.id}` : "/api/room-bookings"
      const method = editingBooking ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(editingBooking ? "Booking updated successfully!" : "Booking created successfully!")
        setIsCreateDialogOpen(false)
        setEditingBooking(null)
        resetForm()
        loadBookings()
      } else {
        toast.error(result.error || "Failed to save booking")
      }
    } catch (error) {
      console.error("Error saving booking:", error)
      toast.error("Failed to save booking")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (bookingId: string) => {
    if (!confirm("Are you sure you want to delete this booking?")) {
      return
    }

    try {
      const response = await fetch(`/api/room-bookings/${bookingId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Booking deleted successfully!")
        loadBookings()
      } else {
        const result = await response.json()
        toast.error(result.error || "Failed to delete booking")
      }
    } catch (error) {
      console.error("Error deleting booking:", error)
      toast.error("Failed to delete booking")
    }
  }

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/room-bookings/${bookingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (response.ok) {
        toast.success("Booking status updated!")
        loadBookings()
      } else {
        const result = await response.json()
        toast.error(result.error || "Failed to update status")
      }
    } catch (error) {
      console.error("Error updating status:", error)
      toast.error("Failed to update status")
    }
  }

  const resetForm = () => {
    setFormData({
      room_id: "",
      client_id: "",
      staff_id: "",
      title: "",
      description: "",
      start_time: "",
      end_time: "",
      booking_type: "appointment",
      status: "scheduled",
      notes: "",
    })
  }

  const openEditDialog = (booking: RoomBooking) => {
    setEditingBooking(booking)
    setFormData({
      room_id: booking.room_id || "",
      client_id: booking.client_id || "",
      staff_id: booking.staff_id || "",
      title: booking.title,
      description: booking.description || "",
      start_time: booking.start_time.slice(0, 16), // Format for datetime-local input
      end_time: booking.end_time.slice(0, 16),
      booking_type: booking.booking_type,
      status: booking.status,
      notes: booking.notes || "",
    })
    setIsCreateDialogOpen(true)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { color: "bg-blue-100 text-blue-800", icon: Clock },
      confirmed: { color: "bg-green-100 text-green-800", icon: CheckCircle },
      cancelled: { color: "bg-red-100 text-red-800", icon: XCircle },
      completed: { color: "bg-gray-100 text-gray-800", icon: CheckCircle },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled
    const Icon = config.icon

    return (
      <Badge className={`${config.color} flex items-center space-x-1`}>
        <Icon className="h-3 w-3" />
        <span className="capitalize">{status}</span>
      </Badge>
    )
  }

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      searchTerm === "" ||
      booking.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.client_profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.rooms?.name?.toLowerCase().includes(searchTerm.toLowerCase())

    return matchesSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Room Booking Management</h1>
          <p className="text-gray-600">Manage room bookings and appointments</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                resetForm()
                setEditingBooking(null)
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              New Booking
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingBooking ? "Edit Booking" : "Create New Booking"}</DialogTitle>
              <DialogDescription>
                {editingBooking ? "Update the booking details" : "Fill in the details to create a new booking"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Booking title"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="booking_type">Type</Label>
                  <Select
                    value={formData.booking_type}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, booking_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="appointment">Appointment</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="blocked">Blocked Time</SelectItem>
                      <SelectItem value="event">Event</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="room_id">Room</Label>
                  <Select
                    value={formData.room_id}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, room_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select room" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-4 w-4" />
                            <span>{room.name}</span>
                            {room.room_type && <Badge variant="outline">{room.room_type}</Badge>}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="client_id">Client</Label>
                  <Select
                    value={formData.client_id}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, client_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          <div>
                            <div className="font-medium">{client.full_name}</div>
                            <div className="text-sm text-gray-500">{client.email}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time *</Label>
                  <Input
                    id="start_time"
                    type="datetime-local"
                    value={formData.start_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, start_time: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time *</Label>
                  <Input
                    id="end_time"
                    type="datetime-local"
                    value={formData.end_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Booking description"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes"
                  rows={2}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {editingBooking ? "Updating..." : "Creating..."}
                    </>
                  ) : editingBooking ? (
                    "Update Booking"
                  ) : (
                    "Create Booking"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="calendar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
          <TabsTrigger value="list">List View</TabsTrigger>
        </TabsList>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search bookings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={roomFilter} onValueChange={setRoomFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rooms</SelectItem>
              {rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>
                  {room.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(selectedDate, "PPP")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <TabsContent value="calendar" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bookings for {format(selectedDate, "PPPP")}</CardTitle>
              <CardDescription>
                {filteredBookings.length} booking{filteredBookings.length !== 1 ? "s" : ""} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading bookings...</span>
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No bookings found for the selected date</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBookings.map((booking) => (
                    <Card key={booking.id} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-semibold text-lg">{booking.title}</h3>
                              {getStatusBadge(booking.status)}
                              <Badge variant="outline" className="capitalize">
                                {booking.booking_type}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                              <div className="flex items-center space-x-1">
                                <Clock className="h-4 w-4" />
                                <span>
                                  {format(new Date(booking.start_time), "HH:mm")} -{" "}
                                  {format(new Date(booking.end_time), "HH:mm")}
                                </span>
                              </div>
                              {booking.rooms && (
                                <div className="flex items-center space-x-1">
                                  <MapPin className="h-4 w-4" />
                                  <span>{booking.rooms.name}</span>
                                </div>
                              )}
                              {booking.client_profiles && (
                                <div className="flex items-center space-x-1">
                                  <User className="h-4 w-4" />
                                  <span>{booking.client_profiles.full_name}</span>
                                </div>
                              )}
                              <div className="text-xs text-gray-500">ID: {booking.id.slice(0, 8)}...</div>
                            </div>
                            {booking.description && <p className="mt-2 text-sm text-gray-600">{booking.description}</p>}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Select
                              value={booking.status}
                              onValueChange={(value) => handleStatusUpdate(booking.id, value)}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="scheduled">Scheduled</SelectItem>
                                <SelectItem value="confirmed">Confirmed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(booking)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(booking.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Bookings</CardTitle>
              <CardDescription>Complete list of room bookings with filtering options</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading bookings...</span>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBookings.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.title}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{format(new Date(booking.start_time), "MMM dd, yyyy")}</div>
                            <div className="text-gray-500">
                              {format(new Date(booking.start_time), "HH:mm")} -{" "}
                              {format(new Date(booking.end_time), "HH:mm")}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{booking.rooms ? booking.rooms.name : "No room assigned"}</TableCell>
                        <TableCell>
                          {booking.client_profiles ? booking.client_profiles.full_name : "No client assigned"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {booking.booking_type}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(booking.status)}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(booking)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(booking.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
