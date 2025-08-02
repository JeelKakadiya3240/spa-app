"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { CalendarIcon, Clock, MapPin, User, DollarSign, AlertCircle, CheckCircle } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
  rooms?: Room[]
}

interface Room {
  id: string
  name: string
  room_type: {
    name: string
    color: string
    icon: string
  }
  capacity: number
}

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  room_requirements?: string[]
  equipment_requirements?: string[]
}

interface TimeSlot {
  time: string
  available: boolean
  room_id?: string
  room_name?: string
}

interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  membership_number?: string
}

export function IntegratedTreatmentBooking() {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  // Data states
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])

  // Form states
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [selectedTime, setSelectedTime] = useState<TimeSlot | null>(null)
  const [clientInfo, setClientInfo] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    notes: "",
  })

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  // Load treatments when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadTreatments(selectedLocation.id)
    }
  }, [selectedLocation])

  // Load time slots when date changes
  useEffect(() => {
    if (selectedDate && selectedTreatment && selectedLocation) {
      loadTimeSlots(selectedLocation.id, selectedTreatment.id, selectedDate)
    }
  }, [selectedDate, selectedTreatment, selectedLocation])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()
      if (data.success && data.locations) {
        setLocations(data.locations)
      } else {
        toast.error("Failed to load locations")
      }
    } catch (error) {
      toast.error("Error loading locations")
      console.error("Error loading locations:", error)
    }
  }

  const loadTreatments = async (locationId: string) => {
    try {
      const response = await fetch(`/api/treatments/enhanced?location_id=${locationId}`)
      const data = await response.json()
      if (data.treatments) {
        setTreatments(data.treatments)
      } else {
        toast.error("Failed to load treatments")
      }
    } catch (error) {
      toast.error("Error loading treatments")
      console.error("Error loading treatments:", error)
    }
  }

  const loadTimeSlots = async (locationId: string, treatmentId: string, date: Date) => {
    try {
      const dateStr = format(date, "yyyy-MM-dd")
      const response = await fetch(
        `/api/room-bookings/availability?location_id=${locationId}&treatment_id=${treatmentId}&date=${dateStr}`,
      )
      const data = await response.json()
      if (data.time_slots) {
        setTimeSlots(data.time_slots)
      } else {
        // Generate default time slots if API doesn't return them
        const defaultSlots: TimeSlot[] = []
        for (let hour = 9; hour <= 17; hour++) {
          for (const minute of [0, 30]) {
            const time = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
            defaultSlots.push({
              time,
              available: Math.random() > 0.3, // Random availability for demo
            })
          }
        }
        setTimeSlots(defaultSlots)
      }
    } catch (error) {
      toast.error("Error loading time slots")
      console.error("Error loading time slots:", error)
    }
  }

  const handleBooking = async () => {
    if (!selectedLocation || !selectedTreatment || !selectedDate || !selectedTime) {
      toast.error("Please complete all booking details")
      return
    }

    if (!clientInfo.first_name || !clientInfo.last_name || !clientInfo.email || !clientInfo.phone) {
      toast.error("Please fill in all client information")
      return
    }

    setLoading(true)
    try {
      const bookingData = {
        location_id: selectedLocation.id,
        treatment_id: selectedTreatment.id,
        appointment_date: format(selectedDate, "yyyy-MM-dd"),
        appointment_time: selectedTime.time,
        room_id: selectedTime.room_id,
        client_info: clientInfo,
        duration: selectedTreatment.duration,
        total_price: selectedTreatment.base_price,
      }

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      const result = await response.json()

      if (result.success) {
        toast.success("Booking confirmed successfully!")
        setStep(5) // Success step
      } else {
        toast.error(result.error || "Failed to create booking")
      }
    } catch (error) {
      toast.error("Error creating booking")
      console.error("Booking error:", error)
    } finally {
      setLoading(false)
    }
  }

  const resetBooking = () => {
    setStep(1)
    setSelectedLocation(null)
    setSelectedTreatment(null)
    setSelectedDate(undefined)
    setSelectedTime(null)
    setClientInfo({
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      notes: "",
    })
    setTimeSlots([])
  }

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MapPin className="h-5 w-5" />
                <span>Select Location</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {locations.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                  <p className="text-muted-foreground">No locations available</p>
                  <Button onClick={loadLocations} className="mt-4">
                    Retry Loading Locations
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {locations.map((location) => (
                    <Card
                      key={location.id}
                      className={`cursor-pointer transition-colors ${
                        selectedLocation?.id === location.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                      }`}
                      onClick={() => setSelectedLocation(location)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium">{location.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {location.city}, {location.state}
                            </p>
                          </div>
                          {selectedLocation?.id === location.id && <CheckCircle className="h-5 w-5 text-green-500" />}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {selectedLocation && (
                <Button onClick={() => setStep(2)} className="w-full">
                  Continue to Treatments
                </Button>
              )}
            </CardContent>
          </Card>
        )

      case 2:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Clock className="h-5 w-5" />
                  <span>Select Treatment</span>
                </div>
                <Badge variant="outline">{selectedLocation?.name}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {treatments.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                  <p className="text-muted-foreground">No treatments available at this location</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {treatments.map((treatment) => (
                    <Card
                      key={treatment.id}
                      className={`cursor-pointer transition-colors ${
                        selectedTreatment?.id === treatment.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                      }`}
                      onClick={() => setSelectedTreatment(treatment)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium">{treatment.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{treatment.description}</p>
                            <div className="flex items-center space-x-4 mt-2">
                              <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                <span>{treatment.duration} min</span>
                              </div>
                              <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                                <DollarSign className="h-4 w-4" />
                                <span>${treatment.base_price}</span>
                              </div>
                            </div>
                          </div>
                          {selectedTreatment?.id === treatment.id && (
                            <CheckCircle className="h-5 w-5 text-green-500 ml-2" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                  Back
                </Button>
                {selectedTreatment && (
                  <Button onClick={() => setStep(3)} className="flex-1">
                    Continue to Date & Time
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )

      case 3:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CalendarIcon className="h-5 w-5" />
                  <span>Select Date & Time</span>
                </div>
                <Badge variant="outline">{selectedTreatment?.name}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Select Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date() || date < new Date("1900-01-01")}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {selectedDate && (
                <div>
                  <Label>Available Times</Label>
                  {timeSlots.length === 0 ? (
                    <p className="text-muted-foreground text-sm mt-2">Loading available times...</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {timeSlots.map((slot) => (
                        <Button
                          key={slot.time}
                          variant={selectedTime?.time === slot.time ? "default" : "outline"}
                          size="sm"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot)}
                          className="text-xs"
                        >
                          {slot.time}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                  Back
                </Button>
                {selectedDate && selectedTime && (
                  <Button onClick={() => setStep(4)} className="flex-1">
                    Continue to Client Info
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )

      case 4:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>Client Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Booking Summary */}
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <h4 className="font-medium">Booking Summary</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Location:</strong> {selectedLocation?.name}
                  </p>
                  <p>
                    <strong>Treatment:</strong> {selectedTreatment?.name}
                  </p>
                  <p>
                    <strong>Date:</strong> {selectedDate ? format(selectedDate, "PPP") : ""}
                  </p>
                  <p>
                    <strong>Time:</strong> {selectedTime?.time}
                  </p>
                  <p>
                    <strong>Duration:</strong> {selectedTreatment?.duration} minutes
                  </p>
                  <p>
                    <strong>Price:</strong> ${selectedTreatment?.base_price}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Client Form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={clientInfo.first_name}
                    onChange={(e) => setClientInfo({ ...clientInfo, first_name: e.target.value })}
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={clientInfo.last_name}
                    onChange={(e) => setClientInfo({ ...clientInfo, last_name: e.target.value })}
                    placeholder="Enter last name"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={clientInfo.email}
                  onChange={(e) => setClientInfo({ ...clientInfo, email: e.target.value })}
                  placeholder="Enter email address"
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={clientInfo.phone}
                  onChange={(e) => setClientInfo({ ...clientInfo, phone: e.target.value })}
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <Label htmlFor="notes">Special Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={clientInfo.notes}
                  onChange={(e) => setClientInfo({ ...clientInfo, notes: e.target.value })}
                  placeholder="Any special requests or notes..."
                  rows={3}
                />
              </div>

              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setStep(3)} className="flex-1">
                  Back
                </Button>
                <Button onClick={handleBooking} disabled={loading} className="flex-1">
                  {loading ? "Booking..." : "Confirm Booking"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )

      case 5:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span>Booking Confirmed!</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <div className="text-green-600 text-6xl mb-4">
                <CheckCircle className="h-16 w-16 mx-auto" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-medium">Your appointment has been booked successfully!</h3>
                <p className="text-muted-foreground">A confirmation email has been sent to {clientInfo.email}</p>
              </div>

              <div className="bg-muted p-4 rounded-lg text-left">
                <h4 className="font-medium mb-2">Appointment Details</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>Client:</strong> {clientInfo.first_name} {clientInfo.last_name}
                  </p>
                  <p>
                    <strong>Location:</strong> {selectedLocation?.name}
                  </p>
                  <p>
                    <strong>Treatment:</strong> {selectedTreatment?.name}
                  </p>
                  <p>
                    <strong>Date & Time:</strong> {selectedDate ? format(selectedDate, "PPP") : ""} at{" "}
                    {selectedTime?.time}
                  </p>
                  <p>
                    <strong>Duration:</strong> {selectedTreatment?.duration} minutes
                  </p>
                  <p>
                    <strong>Total:</strong> ${selectedTreatment?.base_price}
                  </p>
                </div>
              </div>

              <Button onClick={resetBooking} className="w-full">
                Book Another Appointment
              </Button>
            </CardContent>
          </Card>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Book Your Treatment</h1>
        <p className="text-muted-foreground">Complete your booking in a few simple steps</p>
      </div>

      {/* Progress indicator */}
      <div className="mb-8">
        <div className="flex items-center space-x-2">
          {[1, 2, 3, 4, 5].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  stepNum === step
                    ? "bg-primary text-primary-foreground"
                    : stepNum < step
                      ? "bg-green-500 text-white"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {stepNum < step ? <CheckCircle className="h-4 w-4" /> : stepNum}
              </div>
              {stepNum < 5 && <div className={`w-12 h-0.5 ${stepNum < step ? "bg-green-500" : "bg-muted"}`} />}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-2">
          <span>Location</span>
          <span>Treatment</span>
          <span>Date & Time</span>
          <span>Client Info</span>
          <span>Confirm</span>
        </div>
      </div>

      {renderStep()}
    </div>
  )
}

// Named export

// Default export
export default IntegratedTreatmentBooking
