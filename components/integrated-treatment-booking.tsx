"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Clock, MapPin, DollarSign, AlertCircle } from "lucide-react"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city: string
  state: string
  phone?: string
}

interface Treatment {
  id: string
  name: string
  description?: string
  base_price: number
  duration_minutes: number
  is_active: boolean
}

interface Room {
  id: string
  name: string
  room_type: {
    id: string
    name: string
    color: string
    icon: string
  }
}

interface AvailabilitySlot {
  start_time: string
  end_time: string
  is_available: boolean
  room_id?: string
  room_name?: string
  conflicts?: string[]
}

interface RoomAvailability {
  room: {
    id: string
    name: string
    room_type: {
      id: string
      name: string
      color: string
      icon: string
    }
  }
  available_slots: AvailabilitySlot[]
  equipment_conflicts: any[]
}

interface IntegratedTreatmentBookingProps {
  locationSlug?: string
  preselectedTreatmentId?: string
}

export function IntegratedTreatmentBooking({ locationSlug, preselectedTreatmentId }: IntegratedTreatmentBookingProps) {
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [availability, setAvailability] = useState<RoomAvailability[]>([])

  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [selectedTreatment, setSelectedTreatment] = useState<string>(preselectedTreatmentId || "")
  const [selectedDate, setSelectedDate] = useState<string>("")
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null)
  const [selectedRoom, setSelectedRoom] = useState<string>("")

  const [clientInfo, setClientInfo] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    notes: "",
  })

  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  // Set location if slug provided
  useEffect(() => {
    if (locationSlug && locations.length > 0) {
      const location = locations.find((l) => l.slug === locationSlug)
      if (location) {
        setSelectedLocation(location.id)
      }
    }
  }, [locationSlug, locations])

  // Load treatments when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadTreatments(selectedLocation)
      loadRooms(selectedLocation)
    }
  }, [selectedLocation])

  // Load availability when treatment and date are selected
  useEffect(() => {
    if (selectedLocation && selectedTreatment && selectedDate) {
      loadAvailability()
    }
  }, [selectedLocation, selectedTreatment, selectedDate])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()

      if (data.locations) {
        setLocations(data.locations)
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
    }
  }

  const loadTreatments = async (locationId: string) => {
    try {
      const response = await fetch(`/api/treatments/enhanced?location_id=${locationId}`)
      const data = await response.json()

      if (data.treatments) {
        setTreatments(data.treatments)
      }
    } catch (error) {
      console.error("Error loading treatments:", error)
      toast.error("Failed to load treatments")
    }
  }

  const loadRooms = async (locationId: string) => {
    try {
      const response = await fetch(`/api/rooms?location_id=${locationId}&active=true`)
      const data = await response.json()

      if (data.rooms) {
        setRooms(data.rooms)
      }
    } catch (error) {
      console.error("Error loading rooms:", error)
      toast.error("Failed to load rooms")
    }
  }

  const loadAvailability = async () => {
    if (!selectedLocation || !selectedTreatment || !selectedDate) return

    setLoading(true)
    try {
      const treatment = treatments.find((t) => t.id === selectedTreatment)
      if (!treatment) return

      const startDate = `${selectedDate}T09:00:00Z`
      const endDate = `${selectedDate}T18:00:00Z`

      const response = await fetch("/api/room-bookings/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location_id: selectedLocation,
          treatment_ids: [selectedTreatment],
          start_date: startDate,
          end_date: endDate,
          duration_minutes: treatment.duration_minutes,
        }),
      })

      const data = await response.json()

      if (data.availability) {
        setAvailability(data.availability)
      }
    } catch (error) {
      console.error("Error loading availability:", error)
      toast.error("Failed to load availability")
    } finally {
      setLoading(false)
    }
  }

  const handleBooking = async () => {
    if (!selectedLocation || !selectedTreatment || !selectedSlot || !selectedRoom) {
      toast.error("Please complete all booking details")
      return
    }

    if (!clientInfo.first_name || !clientInfo.last_name || !clientInfo.email) {
      toast.error("Please fill in all required client information")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location_id: selectedLocation,
          treatment_id: selectedTreatment,
          room_id: selectedRoom,
          start_time: selectedSlot.start_time,
          end_time: selectedSlot.end_time,
          client_info: clientInfo,
        }),
      })

      const data = await response.json()

      if (response.ok && data.appointment) {
        toast.success("Booking confirmed successfully!")
        setStep(4) // Success step
      } else {
        toast.error(data.error || "Failed to create booking")
      }
    } catch (error) {
      console.error("Error creating booking:", error)
      toast.error("Failed to create booking")
    } finally {
      setLoading(false)
    }
  }

  const selectedLocationData = locations.find((l) => l.id === selectedLocation)
  const selectedTreatmentData = treatments.find((t) => t.id === selectedTreatment)

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString([], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (step === 4) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-green-600">Booking Confirmed!</CardTitle>
          <CardDescription>Your appointment has been successfully scheduled</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-2">
            <p className="text-lg font-medium">{selectedTreatmentData?.name}</p>
            <p className="text-muted-foreground">{selectedLocationData?.name}</p>
            <p className="text-muted-foreground">
              {selectedDate && formatDate(selectedDate)} at {selectedSlot && formatTime(selectedSlot.start_time)}
            </p>
          </div>
          <Separator />
          <div className="text-center text-sm text-muted-foreground">
            <p>A confirmation email has been sent to {clientInfo.email}</p>
            <p>Please arrive 15 minutes early for your appointment</p>
          </div>
          <Button onClick={() => window.location.reload()} className="w-full">
            Book Another Appointment
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-center space-x-4 mb-8">
        {[1, 2, 3].map((stepNum) => (
          <div key={stepNum} className="flex items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= stepNum ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {stepNum}
            </div>
            {stepNum < 3 && <div className={`w-12 h-0.5 mx-2 ${step > stepNum ? "bg-primary" : "bg-muted"}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: Location & Treatment Selection */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Location & Treatment</CardTitle>
            <CardDescription>Choose your preferred location and the treatment you'd like to book</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Location Selection */}
            {!locationSlug && (
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>{location.name}</span>
                          <span className="text-muted-foreground">
                            - {location.city}, {location.state}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Treatment Selection */}
            {selectedLocation && (
              <div className="space-y-2">
                <Label htmlFor="treatment">Treatment</Label>
                <Select value={selectedTreatment} onValueChange={setSelectedTreatment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        <div className="flex items-center justify-between w-full">
                          <div>
                            <div className="font-medium">{treatment.name}</div>
                            <div className="text-sm text-muted-foreground">{treatment.duration_minutes} minutes</div>
                          </div>
                          <Badge variant="secondary">${treatment.base_price}</Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Treatment Details */}
            {selectedTreatmentData && (
              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">{selectedTreatmentData.name}</h4>
                    {selectedTreatmentData.description && (
                      <p className="text-sm text-muted-foreground">{selectedTreatmentData.description}</p>
                    )}
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{selectedTreatmentData.duration_minutes} minutes</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <DollarSign className="h-4 w-4" />
                        <span>${selectedTreatmentData.base_price}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end">
              <Button onClick={() => setStep(2)} disabled={!selectedLocation || !selectedTreatment}>
                Next: Select Date & Time
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Date, Time & Room Selection */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Date, Time & Room</CardTitle>
            <CardDescription>Choose your preferred date, time slot, and room</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Date Selection */}
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            {/* Available Slots */}
            {selectedDate && (
              <div className="space-y-4">
                <Label>Available Time Slots</Label>
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-2 text-muted-foreground">Loading availability...</p>
                  </div>
                ) : availability.length === 0 ? (
                  <div className="text-center py-8">
                    <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">No availability found for this date</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {availability.map((roomAvailability) => (
                      <Card
                        key={roomAvailability.room.id}
                        className="border-l-4"
                        style={{ borderLeftColor: roomAvailability.room.room_type.color }}
                      >
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center space-x-2">
                            <span>{roomAvailability.room.name}</span>
                            <Badge variant="outline" style={{ color: roomAvailability.room.room_type.color }}>
                              {roomAvailability.room.room_type.name}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {roomAvailability.available_slots
                              .filter((slot) => slot.is_available)
                              .map((slot, index) => (
                                <Button
                                  key={index}
                                  variant={selectedSlot?.start_time === slot.start_time ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => {
                                    setSelectedSlot(slot)
                                    setSelectedRoom(roomAvailability.room.id)
                                  }}
                                  className="text-xs"
                                >
                                  {formatTime(slot.start_time)}
                                </Button>
                              ))}
                          </div>
                          {roomAvailability.available_slots.filter((slot) => slot.is_available).length === 0 && (
                            <p className="text-sm text-muted-foreground">No available slots</p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)} disabled={!selectedSlot || !selectedRoom}>
                Next: Client Information
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Client Information */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
            <CardDescription>Please provide your contact information for the appointment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Booking Summary */}
            <Card className="bg-muted/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span>Treatment:</span>
                  <span className="font-medium">{selectedTreatmentData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Location:</span>
                  <span className="font-medium">{selectedLocationData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date:</span>
                  <span className="font-medium">{selectedDate && formatDate(selectedDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Time:</span>
                  <span className="font-medium">
                    {selectedSlot && `${formatTime(selectedSlot.start_time)} - ${formatTime(selectedSlot.end_time)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Duration:</span>
                  <span className="font-medium">{selectedTreatmentData?.duration_minutes} minutes</span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Total:</span>
                  <span>${selectedTreatmentData?.base_price}</span>
                </div>
              </CardContent>
            </Card>

            {/* Client Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  value={clientInfo.first_name}
                  onChange={(e) => setClientInfo((prev) => ({ ...prev, first_name: e.target.value }))}
                  placeholder="Enter your first name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  value={clientInfo.last_name}
                  onChange={(e) => setClientInfo((prev) => ({ ...prev, last_name: e.target.value }))}
                  placeholder="Enter your last name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={clientInfo.email}
                onChange={(e) => setClientInfo((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="Enter your email address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={clientInfo.phone}
                onChange={(e) => setClientInfo((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Special Requests or Notes</Label>
              <Textarea
                id="notes"
                value={clientInfo.notes}
                onChange={(e) => setClientInfo((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Any special requests or notes for your appointment"
                rows={3}
              />
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                onClick={handleBooking}
                disabled={loading || !clientInfo.first_name || !clientInfo.last_name || !clientInfo.email}
              >
                {loading ? "Booking..." : "Confirm Booking"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Also export as default for backward compatibility
export default IntegratedTreatmentBooking
