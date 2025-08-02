"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Clock, MapPin, User, Zap } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  consent_required: boolean
  consent_text?: string
}

interface Room {
  id: string
  name: string
  description: string
  room_type_id: string
  capacity: number
}

interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
}

interface TimeSlot {
  time: string
  available: boolean
  room_id?: string
  room_name?: string
}

export function IntegratedTreatmentBooking() {
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])

  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [selectedTreatment, setSelectedTreatment] = useState<string>("")
  const [selectedClient, setSelectedClient] = useState<string>("")
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [selectedRoom, setSelectedRoom] = useState<string>("")
  const [notes, setNotes] = useState<string>("")
  const [consentGiven, setConsentGiven] = useState<boolean>(false)

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState<string>("")

  // Load initial data
  useEffect(() => {
    loadLocations()
    loadClients()
  }, [])

  // Load treatments when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadTreatments()
    }
  }, [selectedLocation])

  // Load rooms when treatment changes
  useEffect(() => {
    if (selectedLocation && selectedTreatment) {
      loadRooms()
    }
  }, [selectedLocation, selectedTreatment])

  // Load time slots when date changes
  useEffect(() => {
    if (selectedLocation && selectedTreatment && selectedDate) {
      loadTimeSlots()
    }
  }, [selectedLocation, selectedTreatment, selectedDate])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        const data = await response.json()
        setLocations(data)
      }
    } catch (error) {
      console.error("Error loading locations:", error)
    }
  }

  const loadTreatments = async () => {
    try {
      const response = await fetch("/api/treatments/enhanced")
      if (response.ok) {
        const data = await response.json()
        setTreatments(data)
      }
    } catch (error) {
      console.error("Error loading treatments:", error)
    }
  }

  const loadClients = async () => {
    try {
      const response = await fetch("/api/clients")
      if (response.ok) {
        const data = await response.json()
        setClients(data)
      }
    } catch (error) {
      console.error("Error loading clients:", error)
    }
  }

  const loadRooms = async () => {
    try {
      const response = await fetch(`/api/rooms?location_id=${selectedLocation}&treatment_id=${selectedTreatment}`)
      if (response.ok) {
        const data = await response.json()
        setRooms(data)
      }
    } catch (error) {
      console.error("Error loading rooms:", error)
    }
  }

  const loadTimeSlots = async () => {
    try {
      const dateStr = format(selectedDate!, "yyyy-MM-dd")
      const response = await fetch(
        `/api/room-bookings/availability?location_id=${selectedLocation}&treatment_id=${selectedTreatment}&date=${dateStr}`,
      )
      if (response.ok) {
        const data = await response.json()
        setTimeSlots(data)
      }
    } catch (error) {
      console.error("Error loading time slots:", error)
    }
  }

  const handleBooking = async () => {
    if (!selectedLocation || !selectedTreatment || !selectedClient || !selectedDate || !selectedTime) {
      setError("Please fill in all required fields")
      return
    }

    const selectedTreatmentData = treatments.find((t) => t.id === selectedTreatment)
    if (selectedTreatmentData?.consent_required && !consentGiven) {
      setError("Please provide consent for this treatment")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const bookingData = {
        location_id: selectedLocation,
        treatment_id: selectedTreatment,
        client_id: selectedClient,
        room_id: selectedRoom,
        booking_date: format(selectedDate, "yyyy-MM-dd"),
        start_time: selectedTime,
        notes: notes || undefined,
        consent_given: selectedTreatmentData?.consent_required ? consentGiven : undefined,
      }

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      if (response.ok) {
        const result = await response.json()
        setSuccess(`Booking created successfully! Booking ID: ${result.booking_id}`)

        // Reset form
        setSelectedTreatment("")
        setSelectedClient("")
        setSelectedDate(undefined)
        setSelectedTime("")
        setSelectedRoom("")
        setNotes("")
        setConsentGiven(false)
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to create booking")
      }
    } catch (error) {
      setError("Network error occurred")
      console.error("Booking error:", error)
    } finally {
      setLoading(false)
    }
  }

  const selectedTreatmentData = treatments.find((t) => t.id === selectedTreatment)
  const selectedLocationData = locations.find((l) => l.id === selectedLocation)
  const selectedClientData = clients.find((c) => c.id === selectedClient)

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Integrated Treatment Booking
          </CardTitle>
          <CardDescription>Complete booking system with room allocation and conflict detection</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Location Selection */}
          <div className="space-y-2">
            <Label htmlFor="location">Location *</Label>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger>
                <SelectValue placeholder="Select a location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {location.name} - {location.city}, {location.state}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Treatment Selection */}
          {selectedLocation && (
            <div className="space-y-2">
              <Label htmlFor="treatment">Treatment *</Label>
              <Select value={selectedTreatment} onValueChange={setSelectedTreatment}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a treatment" />
                </SelectTrigger>
                <SelectContent>
                  {treatments.map((treatment) => (
                    <SelectItem key={treatment.id} value={treatment.id}>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4" />
                          {treatment.name}
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Badge variant="secondary">${treatment.base_price}</Badge>
                          <Badge variant="outline">
                            <Clock className="h-3 w-3 mr-1" />
                            {treatment.duration}min
                          </Badge>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedTreatmentData && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">{selectedTreatmentData.description}</p>
                  {selectedTreatmentData.consent_required && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm text-yellow-800 font-medium">⚠️ Consent Required</p>
                      <p className="text-sm text-yellow-700 mt-1">{selectedTreatmentData.consent_text}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Client Selection */}
          {selectedTreatment && (
            <div className="space-y-2">
              <Label htmlFor="client">Client *</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {client.first_name} {client.last_name} - {client.email}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Date Selection */}
          {selectedClient && (
            <div className="space-y-2">
              <Label>Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Time Slot Selection */}
          {selectedDate && timeSlots.length > 0 && (
            <div className="space-y-2">
              <Label>Available Time Slots *</Label>
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((slot) => (
                  <Button
                    key={slot.time}
                    variant={selectedTime === slot.time ? "default" : "outline"}
                    disabled={!slot.available}
                    onClick={() => {
                      setSelectedTime(slot.time)
                      if (slot.room_id) {
                        setSelectedRoom(slot.room_id)
                      }
                    }}
                    className="text-sm"
                  >
                    {slot.time}
                    {slot.room_name && <span className="ml-1 text-xs opacity-70">({slot.room_name})</span>}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Room Selection (if multiple rooms available) */}
          {selectedTime && rooms.length > 1 && (
            <div className="space-y-2">
              <Label htmlFor="room">Room</Label>
              <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a room" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.name} - {room.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Notes */}
          {selectedTime && (
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requests or notes..."
                rows={3}
              />
            </div>
          )}

          {/* Consent Checkbox */}
          {selectedTreatmentData?.consent_required && (
            <div className="flex items-start space-x-2">
              <input
                type="checkbox"
                id="consent"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-1"
              />
              <Label htmlFor="consent" className="text-sm">
                I understand and consent to the treatment described above, including any risks and aftercare
                requirements.
              </Label>
            </div>
          )}

          {/* Error/Success Messages */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 text-sm">{success}</p>
            </div>
          )}

          {/* Booking Summary */}
          {selectedLocation && selectedTreatment && selectedClient && selectedDate && selectedTime && (
            <Card className="bg-muted/50">
              <CardHeader>
                <CardTitle className="text-lg">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">Location:</span>
                  <span>{selectedLocationData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Treatment:</span>
                  <span>{selectedTreatmentData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Client:</span>
                  <span>
                    {selectedClientData?.first_name} {selectedClientData?.last_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Date & Time:</span>
                  <span>
                    {format(selectedDate, "PPP")} at {selectedTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Duration:</span>
                  <span>{selectedTreatmentData?.duration} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Price:</span>
                  <span>${selectedTreatmentData?.base_price}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Book Button */}
          <Button
            onClick={handleBooking}
            disabled={
              loading || !selectedLocation || !selectedTreatment || !selectedClient || !selectedDate || !selectedTime
            }
            className="w-full"
            size="lg"
          >
            {loading ? "Creating Booking..." : "Book Appointment"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
