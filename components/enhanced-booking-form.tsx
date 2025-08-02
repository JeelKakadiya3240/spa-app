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
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, Clock, MapPin, User, Wrench, CheckCircle, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
}

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  price: number
}

interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
}

interface Staff {
  id: string
  first_name: string
  last_name: string
  email: string
  role: string
}

interface Room {
  id: string
  name: string
  room_number: string
  room_types: {
    name: string
    color: string
  }
}

interface Equipment {
  id: string
  name: string
  description: string
  is_portable: boolean
}

export default function EnhancedBookingForm() {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Data states
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [rooms, setRooms] = useState<Room[]>([])

  // Form states
  const [selectedLocation, setSelectedLocation] = useState("")
  const [selectedTreatment, setSelectedTreatment] = useState("")
  const [selectedClient, setSelectedClient] = useState("")
  const [selectedStaff, setSelectedStaff] = useState("")
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedRoom, setSelectedRoom] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [selectedEquipment, setSelectedEquipment] = useState<{ [key: string]: number }>({})
  const [bookingTitle, setBookingTitle] = useState("")
  const [bookingDescription, setBookingDescription] = useState("")
  const [bookingType, setBookingType] = useState("appointment")

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  // Load rooms when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadRooms()
    }
  }, [selectedLocation])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      const [locationsRes, treatmentsRes, clientsRes, staffRes, equipmentRes] = await Promise.all([
        fetch("/api/locations"),
        fetch("/api/treatments?active=true"),
        fetch("/api/clients?active=true"),
        fetch("/api/users?role=therapist"),
        fetch("/api/equipment?portable=true&active=true"),
      ])

      const [locationsData, treatmentsData, clientsData, staffData, equipmentData] = await Promise.all([
        locationsRes.json(),
        treatmentsRes.json(),
        clientsRes.json(),
        staffRes.json(),
        equipmentRes.json(),
      ])

      setLocations(locationsData.locations || locationsData || [])
      setTreatments(treatmentsData.treatments || treatmentsData || [])
      setClients(clientsData.clients || clientsData || [])
      setStaff(staffData.users || staffData || [])
      setEquipment(equipmentData.equipment || equipmentData || [])
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast.error("Failed to load form data")
    } finally {
      setLoading(false)
    }
  }

  const loadRooms = async () => {
    try {
      const response = await fetch(`/api/rooms?location_id=${selectedLocation}&active=true`)
      const data = await response.json()
      setRooms(data.rooms || data || [])
    } catch (error) {
      console.error("Error loading rooms:", error)
      toast.error("Failed to load rooms")
    }
  }

  const generateTimeSlots = () => {
    const slots = []
    for (let hour = 9; hour < 20; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
        slots.push(timeString)
      }
    }
    return slots
  }

  const checkAvailability = async (roomId: string, timeSlot: string) => {
    if (!selectedDate || !selectedTreatment) return false

    try {
      const treatment = treatments.find((t) => t.id === selectedTreatment)
      const duration = treatment?.duration || 60

      const startTime = `${format(selectedDate, "yyyy-MM-dd")}T${timeSlot}:00`
      const endTime = new Date(new Date(startTime).getTime() + duration * 60000).toISOString()

      const response = await fetch(
        `/api/room-bookings/availability?room_id=${roomId}&start_time=${startTime}&end_time=${endTime}`,
      )
      const data = await response.json()

      return data.available
    } catch (error) {
      console.error("Error checking availability:", error)
      return false
    }
  }

  const handleSubmit = async () => {
    if (
      !selectedLocation ||
      !selectedTreatment ||
      !selectedClient ||
      !selectedDate ||
      !selectedRoom ||
      !selectedTime ||
      !bookingTitle
    ) {
      toast.error("Please fill in all required fields")
      return
    }

    setSubmitting(true)
    try {
      const treatment = treatments.find((t) => t.id === selectedTreatment)
      const duration = treatment?.duration || 60

      const startTime = `${format(selectedDate, "yyyy-MM-dd")}T${selectedTime}:00`
      const endTime = new Date(new Date(startTime).getTime() + duration * 60000).toISOString()

      const equipmentRequirements = Object.entries(selectedEquipment)
        .filter(([_, quantity]) => quantity > 0)
        .map(([equipmentId, quantity]) => ({
          equipment_id: equipmentId,
          quantity,
        }))

      const bookingData = {
        room_id: selectedRoom,
        client_id: selectedClient,
        staff_id: selectedStaff || null,
        booking_type: bookingType,
        title: bookingTitle,
        description: bookingDescription,
        start_time: startTime,
        end_time: endTime,
        equipment: equipmentRequirements,
      }

      const response = await fetch("/api/room-bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success("Booking created successfully!")
        setCurrentStep(5) // Success step
      } else {
        toast.error(result.error || "Failed to create booking")
      }
    } catch (error) {
      console.error("Error creating booking:", error)
      toast.error("Failed to create booking")
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setCurrentStep(1)
    setSelectedLocation("")
    setSelectedTreatment("")
    setSelectedClient("")
    setSelectedStaff("")
    setSelectedDate(undefined)
    setSelectedRoom("")
    setSelectedTime("")
    setSelectedEquipment({})
    setBookingTitle("")
    setBookingDescription("")
    setBookingType("appointment")
  }

  const canProceedToStep2 = selectedLocation && selectedTreatment && selectedClient
  const canProceedToStep3 = canProceedToStep2 && selectedDate && selectedRoom && selectedTime
  const canProceedToStep4 = canProceedToStep3 && bookingTitle

  if (loading && currentStep === 1) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading booking form...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3, 4, 5].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={`
              w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
              ${currentStep >= step ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"}
            `}
            >
              {currentStep > step ? <CheckCircle className="h-5 w-5" /> : step}
            </div>
            {step < 5 && (
              <div
                className={`
                w-16 h-1 mx-2
                ${currentStep > step ? "bg-blue-600" : "bg-gray-200"}
              `}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Information */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>Step 1: Basic Information</span>
            </CardTitle>
            <CardDescription>Select the location, treatment, and client for this booking</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>{location.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="treatment">Treatment *</Label>
                <Select value={selectedTreatment} onValueChange={setSelectedTreatment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{treatment.name}</span>
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <Clock className="h-3 w-3" />
                            <span>{treatment.duration}min</span>
                            <span>${treatment.price}</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="client">Client *</Label>
                <Select value={selectedClient} onValueChange={setSelectedClient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        <div>
                          <div className="font-medium">
                            {client.first_name} {client.last_name}
                          </div>
                          <div className="text-sm text-gray-500">{client.email}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="staff">Staff (Optional)</Label>
                <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {staff.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        <div>
                          <div className="font-medium">
                            {member.first_name} {member.last_name}
                          </div>
                          <div className="text-sm text-gray-500 capitalize">{member.role}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="booking-type">Booking Type</Label>
              <Select value={bookingType} onValueChange={setBookingType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="appointment">Appointment</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="blocked">Blocked Time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => setCurrentStep(2)} disabled={!canProceedToStep2}>
                Next: Select Date & Time
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Date, Room & Time Selection */}
      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CalendarIcon className="h-5 w-5" />
              <span>Step 2: Date, Room & Time Selection</span>
            </CardTitle>
            <CardDescription>Choose your preferred date, room, and time slot</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Select Date *</Label>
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
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Treatment Duration</Label>
                <div className="p-3 bg-gray-50 rounded-md">
                  {selectedTreatment ? (
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span>{treatments.find((t) => t.id === selectedTreatment)?.duration} minutes</span>
                    </div>
                  ) : (
                    <span className="text-gray-500">Select a treatment first</span>
                  )}
                </div>
              </div>
            </div>

            {selectedDate && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Room *</Label>
                  <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select room" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          <div className="flex items-center space-x-2">
                            <Badge
                              style={{ backgroundColor: room.room_types?.color || "#3B82F6" }}
                              className="text-white text-xs"
                            >
                              {room.room_types?.name || "Room"}
                            </Badge>
                            <span>{room.name}</span>
                            <span className="text-sm text-gray-500">#{room.room_number}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedRoom && (
                  <div className="space-y-2">
                    <Label>Available Time Slots *</Label>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                      {generateTimeSlots().map((timeSlot) => (
                        <Button
                          key={timeSlot}
                          variant={selectedTime === timeSlot ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedTime(timeSlot)}
                          className="text-sm"
                        >
                          {timeSlot}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(1)}>
                Back
              </Button>
              <Button onClick={() => setCurrentStep(3)} disabled={!canProceedToStep3}>
                Next: Equipment & Details
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Equipment & Details */}
      {currentStep === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Wrench className="h-5 w-5" />
              <span>Step 3: Equipment & Details</span>
            </CardTitle>
            <CardDescription>Select required equipment and add booking details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label>Required Equipment</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {equipment.map((item) => (
                  <div key={item.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                    <Checkbox
                      id={item.id}
                      checked={(selectedEquipment[item.id] || 0) > 0}
                      onCheckedChange={(checked) => {
                        setSelectedEquipment((prev) => ({
                          ...prev,
                          [item.id]: checked ? 1 : 0,
                        }))
                      }}
                    />
                    <div className="flex-1">
                      <Label htmlFor={item.id} className="font-medium">
                        {item.name}
                      </Label>
                      <p className="text-sm text-gray-500">{item.description}</p>
                    </div>
                    {(selectedEquipment[item.id] || 0) > 0 && (
                      <div className="flex items-center space-x-2">
                        <Label className="text-sm">Qty:</Label>
                        <Input
                          type="number"
                          min="1"
                          max="10"
                          value={selectedEquipment[item.id] || 1}
                          onChange={(e) => {
                            setSelectedEquipment((prev) => ({
                              ...prev,
                              [item.id]: Number.parseInt(e.target.value) || 1,
                            }))
                          }}
                          className="w-16"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Booking Title *</Label>
                <Input
                  id="title"
                  value={bookingTitle}
                  onChange={(e) => setBookingTitle(e.target.value)}
                  placeholder="Enter booking title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  value={bookingDescription}
                  onChange={(e) => setBookingDescription(e.target.value)}
                  placeholder="Add any additional notes or requirements"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(2)}>
                Back
              </Button>
              <Button onClick={() => setCurrentStep(4)} disabled={!canProceedToStep4}>
                Next: Review & Confirm
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Review & Confirm */}
      {currentStep === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5" />
              <span>Step 4: Review & Confirm</span>
            </CardTitle>
            <CardDescription>Please review your booking details before confirming</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Location</Label>
                  <p className="font-medium">{locations.find((l) => l.id === selectedLocation)?.name}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-500">Treatment</Label>
                  <p className="font-medium">{treatments.find((t) => t.id === selectedTreatment)?.name}</p>
                  <p className="text-sm text-gray-500">
                    {treatments.find((t) => t.id === selectedTreatment)?.duration} minutes - $
                    {treatments.find((t) => t.id === selectedTreatment)?.price}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-500">Client</Label>
                  <p className="font-medium">
                    {(() => {
                      const client = clients.find((c) => c.id === selectedClient)
                      return client ? `${client.first_name} ${client.last_name}` : ""
                    })()}
                  </p>
                  <p className="text-sm text-gray-500">{clients.find((c) => c.id === selectedClient)?.email}</p>
                </div>

                {selectedStaff && (
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Staff</Label>
                    <p className="font-medium">
                      {(() => {
                        const member = staff.find((s) => s.id === selectedStaff)
                        return member ? `${member.first_name} ${member.last_name}` : ""
                      })()}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Date & Time</Label>
                  <p className="font-medium">{selectedDate ? format(selectedDate, "PPP") : ""}</p>
                  <p className="text-sm text-gray-500">
                    {selectedTime} - {(() => {
                      if (selectedTime && selectedTreatment) {
                        const treatment = treatments.find((t) => t.id === selectedTreatment)
                        const startTime = new Date(`2000-01-01T${selectedTime}:00`)
                        const endTime = new Date(startTime.getTime() + (treatment?.duration || 60) * 60000)
                        return endTime.toTimeString().slice(0, 5)
                      }
                      return ""
                    })()}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-500">Room</Label>
                  <p className="font-medium">
                    {(() => {
                      const room = rooms.find((r) => r.id === selectedRoom)
                      return room ? `${room.name} (#${room.room_number})` : ""
                    })()}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-500">Booking Type</Label>
                  <Badge variant="outline" className="capitalize">
                    {bookingType}
                  </Badge>
                </div>
              </div>
            </div>

            {Object.keys(selectedEquipment).some((id) => selectedEquipment[id] > 0) && (
              <div>
                <Label className="text-sm font-medium text-gray-500">Equipment</Label>
                <div className="mt-2 space-y-2">
                  {Object.entries(selectedEquipment)
                    .filter(([_, quantity]) => quantity > 0)
                    .map(([equipmentId, quantity]) => {
                      const item = equipment.find((e) => e.id === equipmentId)
                      return (
                        <div key={equipmentId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <span className="font-medium">{item?.name}</span>
                          <Badge variant="secondary">Qty: {quantity}</Badge>
                        </div>
                      )
                    })}
                </div>
              </div>
            )}

            <div>
              <Label className="text-sm font-medium text-gray-500">Title</Label>
              <p className="font-medium">{bookingTitle}</p>
            </div>

            {bookingDescription && (
              <div>
                <Label className="text-sm font-medium text-gray-500">Description</Label>
                <p className="text-sm">{bookingDescription}</p>
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(3)}>
                Back
              </Button>
              <Button onClick={handleSubmit} disabled={submitting} className="bg-green-600 hover:bg-green-700">
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Booking...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Success */}
      {currentStep === 5 && (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-green-600">Booking Created Successfully!</CardTitle>
            <CardDescription>Your booking has been confirmed and saved to the system</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="font-medium">{bookingTitle}</p>
              <p className="text-sm text-gray-600">
                {selectedDate ? format(selectedDate, "PPP") : ""} at {selectedTime}
              </p>
            </div>

            <div className="flex justify-center space-x-4">
              <Button onClick={resetForm}>Create Another Booking</Button>
              <Button variant="outline" onClick={() => (window.location.href = "/admin/bookings")}>
                View All Bookings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
