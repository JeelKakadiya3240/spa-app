"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import {
  MapPin,
  Clock,
  User,
  CreditCard,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  CalendarIcon,
  DollarSign,
  Phone,
  AlertTriangle,
  Loader2,
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  phone: string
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
  full_name: string
  email: string
  phone: string
}

interface TimeSlot {
  time: string
  available: boolean
  room_id?: string
  room_name?: string
}

interface BookingData {
  location_id: string
  treatment_id: string
  room_id: string
  client_id: string
  appointment_date: string
  appointment_time: string
  notes?: string
  payment_method: string
  total_amount: number
}

const STEPS = [
  { id: 1, title: "Location", icon: MapPin },
  { id: 2, title: "Treatment", icon: Clock },
  { id: 3, title: "Room & Time", icon: Calendar },
  { id: 4, title: "Client Info", icon: User },
  { id: 5, title: "Payment", icon: CreditCard },
  { id: 6, title: "Confirmation", icon: CheckCircle },
]

export default function IntegratedTreatmentBooking() {
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Data states
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])

  // Form states
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [isNewClient, setIsNewClient] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<string>("")
  const [notes, setNotes] = useState<string>("")
  const [bookingConfirmation, setBookingConfirmation] = useState<any>(null)

  // New client form
  const [newClientData, setNewClientData] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  })

  // Load initial data
  useEffect(() => {
    loadLocations()
  }, [])

  // Load treatments when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadTreatments()
    }
  }, [selectedLocation])

  // Load rooms when location and treatment change
  useEffect(() => {
    if (selectedLocation && selectedTreatment) {
      loadRooms()
    }
  }, [selectedLocation, selectedTreatment])

  // Load time slots when room and date change
  useEffect(() => {
    if (selectedRoom && selectedDate) {
      loadTimeSlots()
    }
  }, [selectedRoom, selectedDate])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (!response.ok) throw new Error("Failed to load locations")
      const data = await response.json()
      setLocations(data.locations || [])
    } catch (error) {
      console.error("Error loading locations:", error)
      setError("Failed to load locations")
    }
  }

  const loadTreatments = async () => {
    try {
      const response = await fetch("/api/treatments/enhanced")
      if (!response.ok) throw new Error("Failed to load treatments")
      const data = await response.json()
      setTreatments(data.treatments || [])
    } catch (error) {
      console.error("Error loading treatments:", error)
      setError("Failed to load treatments")
    }
  }

  const loadRooms = async () => {
    if (!selectedLocation) return
    try {
      const response = await fetch(`/api/rooms?location_id=${selectedLocation.id}`)
      if (!response.ok) throw new Error("Failed to load rooms")
      const data = await response.json()
      setRooms(data.rooms || [])
    } catch (error) {
      console.error("Error loading rooms:", error)
      setError("Failed to load rooms")
    }
  }

  const loadTimeSlots = async () => {
    if (!selectedRoom || !selectedDate) return
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd")
      const response = await fetch(`/api/room-bookings/availability?room_id=${selectedRoom.id}&date=${dateStr}`)
      if (!response.ok) throw new Error("Failed to load availability")
      const data = await response.json()
      setTimeSlots(data.timeSlots || [])
    } catch (error) {
      console.error("Error loading time slots:", error)
      setError("Failed to load availability")
    }
  }

  const loadClients = async () => {
    try {
      const response = await fetch("/api/clients")
      if (!response.ok) throw new Error("Failed to load clients")
      const data = await response.json()
      setClients(data.clients || [])
    } catch (error) {
      console.error("Error loading clients:", error)
      setError("Failed to load clients")
    }
  }

  const handleNext = async () => {
    setError(null)

    // Validation for each step
    switch (currentStep) {
      case 1:
        if (!selectedLocation) {
          setError("Please select a location")
          return
        }
        break
      case 2:
        if (!selectedTreatment) {
          setError("Please select a treatment")
          return
        }
        break
      case 3:
        if (!selectedRoom || !selectedDate || !selectedTime) {
          setError("Please select a room, date, and time")
          return
        }
        break
      case 4:
        if (!selectedClient && !isNewClient) {
          setError("Please select a client or create a new one")
          return
        }
        if (isNewClient) {
          if (!newClientData.full_name || !newClientData.email || !newClientData.phone) {
            setError("Please fill in all required client information")
            return
          }
        }
        // Load clients for step 4 if not already loaded
        if (clients.length === 0) {
          await loadClients()
        }
        break
      case 5:
        if (!paymentMethod) {
          setError("Please select a payment method")
          return
        }
        // Process booking
        await processBooking()
        return
    }

    setCurrentStep(currentStep + 1)
  }

  const handleBack = () => {
    setError(null)
    setCurrentStep(currentStep - 1)
  }

  const processBooking = async () => {
    setIsLoading(true)
    try {
      let clientId = selectedClient?.id

      // Create new client if needed
      if (isNewClient) {
        const clientResponse = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newClientData),
        })

        if (!clientResponse.ok) {
          throw new Error("Failed to create client")
        }

        const clientData = await clientResponse.json()
        clientId = clientData.client.id
      }

      // Create booking
      const bookingData: BookingData = {
        location_id: selectedLocation!.id,
        treatment_id: selectedTreatment!.id,
        room_id: selectedRoom!.id,
        client_id: clientId!,
        appointment_date: format(selectedDate!, "yyyy-MM-dd"),
        appointment_time: selectedTime,
        notes,
        payment_method: paymentMethod,
        total_amount: selectedTreatment!.base_price,
      }

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to create booking")
      }

      const confirmation = await response.json()
      setBookingConfirmation(confirmation)
      setCurrentStep(6)

      toast({
        title: "Booking Confirmed!",
        description: "Your appointment has been successfully booked.",
      })
    } catch (error: any) {
      console.error("Booking error:", error)
      setError(error.message || "Failed to process booking")
    } finally {
      setIsLoading(false)
    }
  }

  const resetBooking = () => {
    setCurrentStep(1)
    setSelectedLocation(null)
    setSelectedTreatment(null)
    setSelectedRoom(null)
    setSelectedDate(undefined)
    setSelectedTime("")
    setSelectedClient(null)
    setIsNewClient(false)
    setPaymentMethod("")
    setNotes("")
    setBookingConfirmation(null)
    setNewClientData({
      full_name: "",
      email: "",
      phone: "",
      date_of_birth: "",
      emergency_contact_name: "",
      emergency_contact_phone: "",
    })
    setError(null)
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Location</h3>
            <div className="grid gap-4">
              {locations.map((location) => (
                <Card
                  key={location.id}
                  className={`cursor-pointer transition-colors ${
                    selectedLocation?.id === location.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                  }`}
                  onClick={() => setSelectedLocation(location)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold">{location.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {location.address}, {location.city}, {location.state}
                        </p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                          <Phone className="h-3 w-3" />
                          {location.phone}
                        </p>
                      </div>
                      {selectedLocation?.id === location.id && <CheckCircle className="h-5 w-5 text-primary" />}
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
            <div className="grid gap-4">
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
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{treatment.name}</h4>
                          {treatment.category && (
                            <Badge style={{ backgroundColor: treatment.category.color }}>
                              {treatment.category.name}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{treatment.description}</p>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {treatment.duration} min
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />${treatment.base_price}
                          </span>
                        </div>
                      </div>
                      {selectedTreatment?.id === treatment.id && <CheckCircle className="h-5 w-5 text-primary" />}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Select Room, Date & Time</h3>

            {/* Room Selection */}
            <div className="space-y-3">
              <Label>Room</Label>
              <div className="grid gap-3">
                {rooms.map((room) => (
                  <Card
                    key={room.id}
                    className={`cursor-pointer transition-colors ${
                      selectedRoom?.id === room.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                    }`}
                    onClick={() => setSelectedRoom(room)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">{room.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {room.room_type.name} • Capacity: {room.capacity}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge style={{ backgroundColor: room.room_type.color }}>{room.room_type.name}</Badge>
                          {selectedRoom?.id === room.id && <CheckCircle className="h-4 w-4 text-primary" />}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Date Selection */}
            {selectedRoom && (
              <div className="space-y-3">
                <Label>Date</Label>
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
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Time Selection */}
            {selectedRoom && selectedDate && (
              <div className="space-y-3">
                <Label>Available Times</Label>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot) => (
                    <Button
                      key={slot.time}
                      variant={selectedTime === slot.time ? "default" : "outline"}
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className="text-sm"
                    >
                      {slot.time}
                    </Button>
                  ))}
                </div>
                {timeSlots.length === 0 && (
                  <p className="text-sm text-muted-foreground">No available times for this date</p>
                )}
              </div>
            )}
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Client Information</h3>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="new-client"
                  checked={isNewClient}
                  onCheckedChange={(checked) => {
                    setIsNewClient(checked as boolean)
                    if (checked) {
                      setSelectedClient(null)
                    }
                  }}
                />
                <Label htmlFor="new-client">New Client</Label>
              </div>

              {!isNewClient ? (
                <div className="space-y-3">
                  <Label>Select Existing Client</Label>
                  <Select
                    value={selectedClient?.id || ""}
                    onValueChange={(value) => {
                      const client = clients.find((c) => c.id === value)
                      setSelectedClient(client || null)
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          <div>
                            <div className="font-medium">{client.full_name}</div>
                            <div className="text-sm text-muted-foreground">{client.email}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Full Name *</Label>
                      <Input
                        id="full_name"
                        value={newClientData.full_name}
                        onChange={(e) => setNewClientData({ ...newClientData, full_name: e.target.value })}
                        placeholder="Enter full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newClientData.email}
                        onChange={(e) => setNewClientData({ ...newClientData, email: e.target.value })}
                        placeholder="Enter email"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone *</Label>
                      <Input
                        id="phone"
                        value={newClientData.phone}
                        onChange={(e) => setNewClientData({ ...newClientData, phone: e.target.value })}
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date_of_birth">Date of Birth</Label>
                      <Input
                        id="date_of_birth"
                        type="date"
                        value={newClientData.date_of_birth}
                        onChange={(e) => setNewClientData({ ...newClientData, date_of_birth: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact_name">Emergency Contact Name</Label>
                      <Input
                        id="emergency_contact_name"
                        value={newClientData.emergency_contact_name}
                        onChange={(e) => setNewClientData({ ...newClientData, emergency_contact_name: e.target.value })}
                        placeholder="Enter emergency contact name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact_phone">Emergency Contact Phone</Label>
                      <Input
                        id="emergency_contact_phone"
                        value={newClientData.emergency_contact_phone}
                        onChange={(e) =>
                          setNewClientData({ ...newClientData, emergency_contact_phone: e.target.value })
                        }
                        placeholder="Enter emergency contact phone"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Payment & Confirmation</h3>

            {/* Booking Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span>Location:</span>
                  <span className="font-medium">{selectedLocation?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Treatment:</span>
                  <span className="font-medium">{selectedTreatment?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Room:</span>
                  <span className="font-medium">{selectedRoom?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date & Time:</span>
                  <span className="font-medium">
                    {selectedDate && format(selectedDate, "PPP")} at {selectedTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Duration:</span>
                  <span className="font-medium">{selectedTreatment?.duration} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span className="font-medium">
                    {isNewClient ? newClientData.full_name : selectedClient?.full_name}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total:</span>
                  <span>${selectedTreatment?.base_price}</span>
                </div>
              </CardContent>
            </Card>

            {/* Payment Method */}
            <div className="space-y-3">
              <Label>Payment Method</Label>
              <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="cash" id="cash" />
                  <Label htmlFor="cash">Cash</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="card" id="card" />
                  <Label htmlFor="card">Credit/Debit Card</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="check" id="check" />
                  <Label htmlFor="check">Check</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Special Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requests or notes..."
                rows={3}
              />
            </div>
          </div>
        )

      case 6:
        return (
          <div className="text-center space-y-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-green-600 mb-2">Booking Confirmed!</h3>
              <p className="text-muted-foreground">Your appointment has been successfully booked.</p>
            </div>

            {bookingConfirmation && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Confirmation Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-left">
                  <div className="flex justify-between">
                    <span>Booking ID:</span>
                    <span className="font-mono text-sm">{bookingConfirmation.booking_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <Badge variant="default">{bookingConfirmation.status}</Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button onClick={resetBooking} className="w-full">
              Book Another Appointment
            </Button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            const isActive = currentStep === step.id
            const isCompleted = currentStep > step.id

            return (
              <div key={step.id} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    isCompleted
                      ? "bg-primary border-primary text-primary-foreground"
                      : isActive
                        ? "border-primary text-primary"
                        : "border-muted-foreground text-muted-foreground"
                  }`}
                >
                  {isCompleted ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                <div className="ml-2 hidden sm:block">
                  <div
                    className={`text-sm font-medium ${
                      isActive ? "text-primary" : isCompleted ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {step.title}
                  </div>
                </div>
                {index < STEPS.length - 1 && (
                  <div className={`hidden sm:block w-12 h-0.5 mx-4 ${isCompleted ? "bg-primary" : "bg-muted"}`} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <Card className="mb-6 border-destructive">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step Content */}
      <Card>
        <CardContent className="p-6">{renderStepContent()}</CardContent>
      </Card>

      {/* Navigation */}
      {currentStep < 6 && (
        <div className="flex justify-between mt-6">
          <Button variant="outline" onClick={handleBack} disabled={currentStep === 1}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Button onClick={handleNext} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : currentStep === 5 ? (
              <>
                Confirm Booking
                <CheckCircle className="h-4 w-4 ml-2" />
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}

// Add named export
export { IntegratedTreatmentBooking }
