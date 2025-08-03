"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Clock, MapPin, User, CreditCard, CheckCircle } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category?: {
    name: string
    color: string
  }
}

interface Room {
  id: string
  name: string
  capacity: number
  room_type: {
    name: string
    color: string
  }
}

interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  membership_number?: string
}

interface BookingData {
  location_id: string
  treatment_id: string
  room_id: string
  client_id: string
  appointment_date: string
  start_time: string
  end_time: string
  notes?: string
  total_price: number
}

const BOOKING_STEPS = [
  { id: 1, title: "Location", description: "Choose your preferred location" },
  { id: 2, title: "Treatment", description: "Select your treatment" },
  { id: 3, title: "Room", description: "Pick an available room" },
  { id: 4, title: "Date & Time", description: "Schedule your appointment" },
  { id: 5, title: "Client Info", description: "Provide your details" },
  { id: 6, title: "Confirmation", description: "Review and confirm" },
]

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
]

export default function IntegratedTreatmentBooking() {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>()

  const [bookingData, setBookingData] = useState<Partial<BookingData>>({})
  const [clientData, setClientData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    is_new_client: true,
  })

  // Load initial data
  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()
      if (data.success) {
        setLocations(data.locations || [])
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
    }
  }

  const loadTreatments = async (locationId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/treatments/enhanced?location_id=${locationId}`)
      const data = await response.json()
      if (data.success) {
        setTreatments(data.treatments || [])
      }
    } catch (error) {
      console.error("Error loading treatments:", error)
      toast.error("Failed to load treatments")
    } finally {
      setLoading(false)
    }
  }

  const loadRooms = async (locationId: string, treatmentId?: string) => {
    try {
      setLoading(true)
      let url = `/api/rooms?location_id=${locationId}&active=true`
      if (treatmentId) {
        url += `&treatment_id=${treatmentId}`
      }

      const response = await fetch(url)
      const data = await response.json()
      if (data.success) {
        setRooms(data.rooms || [])
      }
    } catch (error) {
      console.error("Error loading rooms:", error)
      toast.error("Failed to load rooms")
    } finally {
      setLoading(false)
    }
  }

  const checkAvailability = async (roomId: string, date: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/room-bookings/availability?room_id=${roomId}&date=${date}`)
      const data = await response.json()
      if (data.success) {
        setAvailableSlots(data.available_slots || [])
      }
    } catch (error) {
      console.error("Error checking availability:", error)
      toast.error("Failed to check availability")
    } finally {
      setLoading(false)
    }
  }

  const handleLocationSelect = (locationId: string) => {
    setBookingData({ ...bookingData, location_id: locationId })
    loadTreatments(locationId)
    setCurrentStep(2)
  }

  const handleTreatmentSelect = (treatmentId: string) => {
    const treatment = treatments.find((t) => t.id === treatmentId)
    setBookingData({
      ...bookingData,
      treatment_id: treatmentId,
      total_price: treatment?.base_price || 0,
    })
    loadRooms(bookingData.location_id!, treatmentId)
    setCurrentStep(3)
  }

  const handleRoomSelect = (roomId: string) => {
    setBookingData({ ...bookingData, room_id: roomId })
    setCurrentStep(4)
  }

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date)
      const dateString = format(date, "yyyy-MM-dd")
      checkAvailability(bookingData.room_id!, dateString)
      setBookingData({ ...bookingData, appointment_date: dateString })
    }
  }

  const handleTimeSelect = (time: string) => {
    const treatment = treatments.find((t) => t.id === bookingData.treatment_id)
    const duration = treatment?.duration || 60
    const startTime = time
    const endTime = addMinutes(time, duration)

    setBookingData({
      ...bookingData,
      start_time: startTime,
      end_time: endTime,
    })
    setCurrentStep(5)
  }

  const addMinutes = (time: string, minutes: number): string => {
    const [hours, mins] = time.split(":").map(Number)
    const totalMinutes = hours * 60 + mins + minutes
    const newHours = Math.floor(totalMinutes / 60)
    const newMins = totalMinutes % 60
    return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`
  }

  const handleClientSubmit = async () => {
    try {
      setLoading(true)

      // Create or find client
      let clientId = ""
      if (clientData.is_new_client) {
        const clientResponse = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(clientData),
        })
        const clientResult = await clientResponse.json()
        if (clientResult.success) {
          clientId = clientResult.client.id
        } else {
          throw new Error("Failed to create client")
        }
      }

      setBookingData({ ...bookingData, client_id: clientId })
      setCurrentStep(6)
    } catch (error) {
      console.error("Error handling client:", error)
      toast.error("Failed to process client information")
    } finally {
      setLoading(false)
    }
  }

  const handleBookingConfirm = async () => {
    try {
      setLoading(true)

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      })

      const result = await response.json()
      if (result.success) {
        toast.success("Booking confirmed successfully!")
        // Reset form
        setCurrentStep(1)
        setBookingData({})
        setClientData({
          first_name: "",
          last_name: "",
          email: "",
          phone: "",
          is_new_client: true,
        })
      } else {
        throw new Error(result.error || "Failed to create booking")
      }
    } catch (error) {
      console.error("Error confirming booking:", error)
      toast.error("Failed to confirm booking")
    } finally {
      setLoading(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Location</h3>
            <div className="grid gap-3">
              {locations.map((location) => (
                <Card
                  key={location.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => handleLocationSelect(location.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <h4 className="font-medium">{location.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {location.address}, {location.city}, {location.state}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Treatment</h3>
            <div className="grid gap-3">
              {treatments.map((treatment) => (
                <Card
                  key={treatment.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => handleTreatmentSelect(treatment.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium">{treatment.name}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{treatment.description}</p>
                        <div className="flex items-center space-x-4 mt-2">
                          <Badge variant="outline">
                            <Clock className="h-3 w-3 mr-1" />
                            {treatment.duration} min
                          </Badge>
                          {treatment.category && (
                            <Badge variant="outline" style={{ backgroundColor: treatment.category.color + "20" }}>
                              {treatment.category.name}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${treatment.base_price}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Room</h3>
            <div className="grid gap-3">
              {rooms.map((room) => (
                <Card
                  key={room.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => handleRoomSelect(room.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">{room.name}</h4>
                        <p className="text-sm text-muted-foreground">Capacity: {room.capacity} people</p>
                      </div>
                      <Badge variant="outline" style={{ backgroundColor: room.room_type.color + "20" }}>
                        {room.room_type.name}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Date & Time</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label>Select Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateSelect}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {selectedDate && (
                <div>
                  <Label>Available Times</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {availableSlots.map((time) => (
                      <Button
                        key={time}
                        variant="outline"
                        size="sm"
                        onClick={() => handleTimeSelect(time)}
                        className="text-xs"
                      >
                        {time}
                      </Button>
                    ))}
                  </div>
                  {availableSlots.length === 0 && (
                    <p className="text-sm text-muted-foreground mt-2">No available slots for this date</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Client Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">First Name</Label>
                <Input
                  id="first_name"
                  value={clientData.first_name}
                  onChange={(e) => setClientData({ ...clientData, first_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="last_name">Last Name</Label>
                <Input
                  id="last_name"
                  value={clientData.last_name}
                  onChange={(e) => setClientData({ ...clientData, last_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={clientData.email}
                  onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={clientData.phone}
                  onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                  required
                />
              </div>
            </div>
            <Button
              onClick={handleClientSubmit}
              disabled={
                loading || !clientData.first_name || !clientData.last_name || !clientData.email || !clientData.phone
              }
              className="w-full"
            >
              {loading ? "Processing..." : "Continue"}
            </Button>
          </div>
        )

      case 6:
        const selectedLocation = locations.find((l) => l.id === bookingData.location_id)
        const selectedTreatment = treatments.find((t) => t.id === bookingData.treatment_id)
        const selectedRoom = rooms.find((r) => r.id === bookingData.room_id)

        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Booking Confirmation</h3>

            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedLocation?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedLocation?.address}, {selectedLocation?.city}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedTreatment?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedTreatment?.duration} minutes - ${selectedTreatment?.base_price}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedRoom?.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedRoom?.room_type.name}</p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}</p>
                  <p className="text-sm text-muted-foreground">
                    {bookingData.start_time} - {bookingData.end_time}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center space-x-3">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    {clientData.first_name} {clientData.last_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {clientData.email} • {clientData.phone}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-muted p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total Amount:</span>
                <span className="text-xl font-bold">${bookingData.total_price}</span>
              </div>
            </div>

            <Button onClick={handleBookingConfirm} disabled={loading} className="w-full" size="lg">
              {loading ? "Confirming..." : "Confirm Booking"}
            </Button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Book Your Treatment</h1>
        <p className="text-muted-foreground">Complete your booking in {BOOKING_STEPS.length} easy steps</p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {BOOKING_STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div
                className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
                ${currentStep >= step.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}
              `}
              >
                {currentStep > step.id ? <CheckCircle className="h-4 w-4" /> : step.id}
              </div>
              {index < BOOKING_STEPS.length - 1 && (
                <div
                  className={`
                  w-12 h-0.5 mx-2
                  ${currentStep > step.id ? "bg-primary" : "bg-muted"}
                `}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2">
          <p className="text-sm font-medium">{BOOKING_STEPS[currentStep - 1]?.title}</p>
          <p className="text-xs text-muted-foreground">{BOOKING_STEPS[currentStep - 1]?.description}</p>
        </div>
      </div>

      {/* Step Content */}
      <Card>
        <CardContent className="p-6">{renderStepContent()}</CardContent>
      </Card>

      {/* Navigation */}
      {currentStep > 1 && currentStep < 6 && (
        <div className="mt-6 flex justify-between">
          <Button variant="outline" onClick={() => setCurrentStep(currentStep - 1)}>
            Previous
          </Button>
        </div>
      )}
    </div>
  )
}

// Named export for the component
export { IntegratedTreatmentBooking }
