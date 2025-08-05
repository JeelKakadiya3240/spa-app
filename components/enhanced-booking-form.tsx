"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, MapPin, User, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  address: string
  phone: string
}

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  price: number
  category: string
}

interface Staff {
  id: string
  name: string
  email: string
  specialties: string[]
}

interface Room {
  id: string
  name: string
  room_type: string
  capacity: number
  location_id: string
}

export default function EnhancedBookingForm() {
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // Form state
  const [selectedLocation, setSelectedLocation] = useState("")
  const [selectedTreatment, setSelectedTreatment] = useState("")
  const [selectedStaff, setSelectedStaff] = useState("")
  const [selectedRoom, setSelectedRoom] = useState("")
  const [appointmentDate, setAppointmentDate] = useState("")
  const [appointmentTime, setAppointmentTime] = useState("")
  const [clientName, setClientName] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [clientPhone, setClientPhone] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Load locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)

      if (locationsError) {
        console.error("Error loading locations:", locationsError)
      } else {
        setLocations(Array.isArray(locationsData) ? locationsData : [])
      }

      // Load treatments
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select("*")
        .eq("is_active", true)

      if (treatmentsError) {
        console.error("Error loading treatments:", treatmentsError)
      } else {
        setTreatments(Array.isArray(treatmentsData) ? treatmentsData : [])
      }

      // Load staff
      const { data: staffData, error: staffError } = await supabase.from("staff").select("*").eq("is_active", true)

      if (staffError) {
        console.error("Error loading staff:", staffError)
      } else {
        setStaff(Array.isArray(staffData) ? staffData : [])
      }

      // Load rooms
      const { data: roomsData, error: roomsError } = await supabase.from("rooms").select("*").eq("is_active", true)

      if (roomsError) {
        console.error("Error loading rooms:", roomsError)
      } else {
        setRooms(Array.isArray(roomsData) ? roomsData : [])
      }
    } catch (err) {
      console.error("Error loading data:", err)
      setError("Failed to load booking data. Please refresh the page.")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError("")
    setSuccess("")

    try {
      const supabase = createClient()

      // Create the booking
      const { data, error } = await supabase.from("appointments").insert([
        {
          location_id: selectedLocation,
          treatment_id: selectedTreatment,
          staff_id: selectedStaff,
          room_id: selectedRoom,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          client_name: clientName,
          client_email: clientEmail,
          client_phone: clientPhone,
          notes: notes,
          status: "scheduled",
          created_at: new Date().toISOString(),
        },
      ])

      if (error) {
        throw error
      }

      setSuccess("Booking created successfully!")

      // Reset form
      setSelectedLocation("")
      setSelectedTreatment("")
      setSelectedStaff("")
      setSelectedRoom("")
      setAppointmentDate("")
      setAppointmentTime("")
      setClientName("")
      setClientEmail("")
      setClientPhone("")
      setNotes("")
    } catch (err) {
      console.error("Error creating booking:", err)
      setError(err instanceof Error ? err.message : "Failed to create booking. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading booking form...</span>
        </div>
      </div>
    )
  }

  const selectedTreatmentData = treatments.find((t) => t.id === selectedTreatment)
  const selectedLocationData = locations.find((l) => l.id === selectedLocation)
  const filteredRooms = rooms.filter((room) => room.location_id === selectedLocation)
  const filteredStaff = staff.filter((s) => (selectedLocation ? true : true)) // You can add location-based filtering here

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-6 w-6" />
            <span>Book an Appointment</span>
          </CardTitle>
          <CardDescription>Schedule your spa treatment with our enhanced booking system</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="mb-6">
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Location Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.length > 0 ? (
                      locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-4 w-4" />
                            <span>{location.name}</span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-locations" disabled>
                        No locations available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {selectedLocationData && (
                  <div className="text-sm text-gray-600">
                    <p>{selectedLocationData.address}</p>
                    <p>{selectedLocationData.phone}</p>
                  </div>
                )}
              </div>

              {/* Treatment Selection */}
              <div className="space-y-2">
                <Label htmlFor="treatment">Treatment</Label>
                <Select value={selectedTreatment} onValueChange={setSelectedTreatment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    {treatments.length > 0 ? (
                      treatments.map((treatment) => (
                        <SelectItem key={treatment.id} value={treatment.id}>
                          <div className="flex flex-col">
                            <span>{treatment.name}</span>
                            <span className="text-sm text-gray-500">
                              {treatment.duration}min - ${treatment.price}
                            </span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-treatments" disabled>
                        No treatments available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {selectedTreatmentData && (
                  <div className="text-sm text-gray-600">
                    <p>{selectedTreatmentData.description}</p>
                    <div className="flex items-center space-x-4 mt-1">
                      <Badge variant="secondary">{selectedTreatmentData.category}</Badge>
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{selectedTreatmentData.duration} minutes</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Staff and Room Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="staff">Preferred Staff Member</Label>
                <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredStaff.length > 0 ? (
                      filteredStaff.map((staffMember) => (
                        <SelectItem key={staffMember.id} value={staffMember.id}>
                          <div className="flex items-center space-x-2">
                            <User className="h-4 w-4" />
                            <span>{staffMember.name}</span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-staff" disabled>
                        No staff available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="room">Room</Label>
                <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredRooms.length > 0 ? (
                      filteredRooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          <div className="flex flex-col">
                            <span>{room.name}</span>
                            <span className="text-sm text-gray-500">
                              {room.room_type} - Capacity: {room.capacity}
                            </span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-rooms" disabled>
                        {selectedLocation ? "No rooms available at this location" : "Select a location first"}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="date">Appointment Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="time">Appointment Time</Label>
                <Input
                  id="time"
                  type="time"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Client Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Client Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="clientName">Full Name</Label>
                  <Input
                    id="clientName"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Enter client name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="clientEmail">Email</Label>
                  <Input
                    id="clientEmail"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="client@example.com"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="clientPhone">Phone Number</Label>
                  <Input
                    id="clientPhone"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Special Notes or Requests</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requests, allergies, or preferences..."
                rows={3}
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting} className="min-w-[150px]">
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Booking...
                  </>
                ) : (
                  "Book Appointment"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
