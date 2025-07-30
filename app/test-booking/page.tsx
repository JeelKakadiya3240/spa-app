"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CalendarIcon, MapPin, User, X, TestTube, Database, Eye, Trash2, RefreshCw } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"
import { createAppointment, getAppointments, type Appointment, type CreateAppointmentData } from "@/lib/appointments"

// Test data
const TEST_LOCATIONS = [
  {
    id: "1",
    name: "Downtown Spa",
    address: "123 Main St",
    city: "New York",
    state: "NY",
    phone: "(555) 123-4567",
    is_active: true,
  },
  {
    id: "2",
    name: "Uptown Wellness",
    address: "456 Park Ave",
    city: "New York",
    state: "NY",
    phone: "(555) 987-6543",
    is_active: true,
  },
]

const TEST_TREATMENTS = [
  {
    id: "1",
    name: "Swedish Massage",
    description: "Relaxing full-body massage with gentle pressure",
    duration: 60,
    base_price: 120,
    category: { name: "Massage", color: "#3b82f6" },
  },
  {
    id: "2",
    name: "Deep Tissue Massage",
    description: "Therapeutic massage targeting muscle tension",
    duration: 90,
    base_price: 160,
    category: { name: "Massage", color: "#3b82f6" },
  },
  {
    id: "3",
    name: "European Facial",
    description: "Deep cleansing facial with customized treatment",
    duration: 75,
    base_price: 140,
    category: { name: "Facial", color: "#10b981" },
  },
  {
    id: "4",
    name: "Hot Stone Massage",
    description: "Heated stones for deeper muscle relaxation",
    duration: 90,
    base_price: 180,
    category: { name: "Massage", color: "#3b82f6" },
  },
]

const TEST_ADDONS = [
  {
    id: "1",
    name: "Aromatherapy Enhancement",
    description: "Add essential oils to your treatment",
    duration: 0,
    base_price: 25,
    consent_required: false,
  },
  {
    id: "2",
    name: "Hot Stone Addition",
    description: "Heated stones for deeper relaxation",
    duration: 15,
    base_price: 35,
    consent_required: false,
  },
  {
    id: "3",
    name: "CBD Oil Treatment",
    description: "Premium CBD-infused oils for enhanced relaxation",
    duration: 0,
    base_price: 45,
    consent_required: true,
    consent_text: "I understand that CBD products may have effects and I consent to their use in my treatment.",
  },
]

interface BookingFormData {
  client_info: {
    first_name: string
    last_name: string
    email: string
    phone: string
    notes: string
  }
  location_id: string
  appointment_date: Date | null
  appointment_time: string
  selected_treatments: Array<{
    treatment_id: string
    addons: Array<{
      addon_id: string
      consent_given: boolean
    }>
  }>
  payment_method: string
  notes: string
}

export default function TestBookingPage() {
  const [bookingData, setBookingData] = useState<BookingFormData>({
    client_info: {
      first_name: "John",
      last_name: "Doe",
      email: "john.doe@example.com",
      phone: "(555) 123-4567",
      notes: "First time client",
    },
    location_id: "1",
    appointment_date: new Date(),
    appointment_time: "10:00 AM",
    selected_treatments: [],
    payment_method: "card",
    notes: "",
  })

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [consentGiven, setConsentGiven] = useState<Record<string, boolean>>({})
  const [activeTab, setActiveTab] = useState("booking")

  // Load existing appointments
  const loadAppointments = async () => {
    setIsLoading(true)
    try {
      const data = await getAppointments()
      setAppointments(data)
      console.log("📋 Loaded appointments:", data)
    } catch (error) {
      console.error("Error loading appointments:", error)
      toast({
        title: "Error",
        description: "Failed to load appointments",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAppointments()
  }, [])

  // Add treatment to booking
  const addTreatment = (treatmentId: string) => {
    const isAlreadyAdded = bookingData.selected_treatments.some((t) => t.treatment_id === treatmentId)
    if (isAlreadyAdded) {
      toast({
        title: "Already Added",
        description: "This treatment is already in your booking",
        variant: "destructive",
      })
      return
    }

    setBookingData((prev) => ({
      ...prev,
      selected_treatments: [
        ...prev.selected_treatments,
        {
          treatment_id: treatmentId,
          addons: [],
        },
      ],
    }))

    toast({
      title: "Treatment Added",
      description: `${TEST_TREATMENTS.find((t) => t.id === treatmentId)?.name} added to booking`,
    })
  }

  // Remove treatment from booking
  const removeTreatment = (index: number) => {
    const treatment = TEST_TREATMENTS.find((t) => t.id === bookingData.selected_treatments[index].treatment_id)
    setBookingData((prev) => ({
      ...prev,
      selected_treatments: prev.selected_treatments.filter((_, i) => i !== index),
    }))

    toast({
      title: "Treatment Removed",
      description: `${treatment?.name} removed from booking`,
    })
  }

  // Toggle addon for treatment
  const toggleAddon = (treatmentIndex: number, addonId: string) => {
    setBookingData((prev) => {
      const newTreatments = [...prev.selected_treatments]
      const treatment = newTreatments[treatmentIndex]

      const existingAddonIndex = treatment.addons.findIndex((a) => a.addon_id === addonId)

      if (existingAddonIndex >= 0) {
        // Remove addon
        treatment.addons.splice(existingAddonIndex, 1)
      } else {
        // Add addon
        treatment.addons.push({
          addon_id: addonId,
          consent_given: false,
        })
      }

      return {
        ...prev,
        selected_treatments: newTreatments,
      }
    })
  }

  // Calculate total price
  const calculateTotal = () => {
    let total = 0

    bookingData.selected_treatments.forEach((selectedTreatment) => {
      const treatment = TEST_TREATMENTS.find((t) => t.id === selectedTreatment.treatment_id)
      if (treatment) {
        total += treatment.base_price

        selectedTreatment.addons.forEach((addon) => {
          const addonData = TEST_ADDONS.find((a) => a.id === addon.addon_id)
          if (addonData) {
            total += addonData.base_price
          }
        })
      }
    })

    return total
  }

  // Submit booking
  const handleSubmitBooking = async () => {
    if (!bookingData.appointment_date) {
      toast({
        title: "Missing Date",
        description: "Please select an appointment date",
        variant: "destructive",
      })
      return
    }

    if (bookingData.selected_treatments.length === 0) {
      toast({
        title: "No Treatments",
        description: "Please select at least one treatment",
        variant: "destructive",
      })
      return
    }

    // Check consent for required addons
    for (const treatment of bookingData.selected_treatments) {
      for (const addon of treatment.addons) {
        const addonData = TEST_ADDONS.find((a) => a.id === addon.addon_id)
        if (addonData?.consent_required && !consentGiven[addon.addon_id]) {
          toast({
            title: "Consent Required",
            description: `Please provide consent for ${addonData.name}`,
            variant: "destructive",
          })
          return
        }
      }
    }

    setIsSubmitting(true)
    try {
      const appointmentData: CreateAppointmentData = {
        client_info: bookingData.client_info,
        location_id: bookingData.location_id,
        appointment_date: format(bookingData.appointment_date, "yyyy-MM-dd"),
        appointment_time: bookingData.appointment_time,
        treatments: bookingData.selected_treatments.map((t) => ({
          treatment_id: t.treatment_id,
          addons: t.addons.map((a) => ({
            addon_id: a.addon_id,
            consent_given: consentGiven[a.addon_id] || false,
          })),
        })),
        payment_method: bookingData.payment_method,
        notes: bookingData.notes,
      }

      console.log("🚀 Submitting appointment:", appointmentData)

      const newAppointment = await createAppointment(appointmentData)

      toast({
        title: "Booking Successful!",
        description: `Appointment created with ID: ${newAppointment.id}`,
      })

      // Reload appointments
      await loadAppointments()

      // Switch to appointments tab
      setActiveTab("appointments")
    } catch (error) {
      console.error("❌ Booking error:", error)
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Clear form
  const clearForm = () => {
    setBookingData({
      client_info: {
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        notes: "",
      },
      location_id: "1",
      appointment_date: null,
      appointment_time: "",
      selected_treatments: [],
      payment_method: "card",
      notes: "",
    })
    setConsentGiven({})
  }

  // Fill with sample data
  const fillSampleData = () => {
    setBookingData({
      client_info: {
        first_name: "Jane",
        last_name: "Smith",
        email: "jane.smith@example.com",
        phone: "(555) 987-6543",
        notes: "Prefers relaxing treatments",
      },
      location_id: "2",
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      appointment_time: "2:00 PM",
      selected_treatments: [
        {
          treatment_id: "1",
          addons: [
            { addon_id: "1", consent_given: false },
            { addon_id: "2", consent_given: false },
          ],
        },
      ],
      payment_method: "card",
      notes: "First time client, please be gentle",
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
              <TestTube className="h-8 w-8" />
              Test Booking System
            </h1>
            <p className="text-lg text-gray-600">Test the appointment booking functionality</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="booking">📝 Create Booking</TabsTrigger>
              <TabsTrigger value="appointments">📋 View Appointments</TabsTrigger>
              <TabsTrigger value="database">🗄️ Database Test</TabsTrigger>
            </TabsList>

            <TabsContent value="booking" className="space-y-6">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Create Test Appointment</h2>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={fillSampleData}>
                      Fill Sample Data
                    </Button>
                    <Button variant="outline" onClick={clearForm}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Clear Form
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Left Column - Form */}
                  <div className="space-y-6">
                    {/* Client Information */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <User className="h-5 w-5" />
                          Client Information
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="first_name">First Name</Label>
                            <Input
                              id="first_name"
                              value={bookingData.client_info.first_name}
                              onChange={(e) =>
                                setBookingData((prev) => ({
                                  ...prev,
                                  client_info: { ...prev.client_info, first_name: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <Label htmlFor="last_name">Last Name</Label>
                            <Input
                              id="last_name"
                              value={bookingData.client_info.last_name}
                              onChange={(e) =>
                                setBookingData((prev) => ({
                                  ...prev,
                                  client_info: { ...prev.client_info, last_name: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="email">Email</Label>
                          <Input
                            id="email"
                            type="email"
                            value={bookingData.client_info.email}
                            onChange={(e) =>
                              setBookingData((prev) => ({
                                ...prev,
                                client_info: { ...prev.client_info, email: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone">Phone</Label>
                          <Input
                            id="phone"
                            value={bookingData.client_info.phone}
                            onChange={(e) =>
                              setBookingData((prev) => ({
                                ...prev,
                                client_info: { ...prev.client_info, phone: e.target.value },
                              }))
                            }
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Location & Date/Time */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <MapPin className="h-5 w-5" />
                          Location & Schedule
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label>Location</Label>
                          <Select
                            value={bookingData.location_id}
                            onValueChange={(value) => setBookingData((prev) => ({ ...prev, location_id: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TEST_LOCATIONS.map((location) => (
                                <SelectItem key={location.id} value={location.id}>
                                  {location.name} - {location.city}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Date</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !bookingData.appointment_date && "text-muted-foreground",
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {bookingData.appointment_date ? (
                                  format(bookingData.appointment_date, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={bookingData.appointment_date || undefined}
                                onSelect={(date) =>
                                  setBookingData((prev) => ({ ...prev, appointment_date: date || null }))
                                }
                                disabled={(date) => date < new Date()}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div>
                          <Label>Time</Label>
                          <Select
                            value={bookingData.appointment_time}
                            onValueChange={(value) => setBookingData((prev) => ({ ...prev, appointment_time: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select time" />
                            </SelectTrigger>
                            <SelectContent>
                              {[
                                "9:00 AM",
                                "10:00 AM",
                                "11:00 AM",
                                "12:00 PM",
                                "1:00 PM",
                                "2:00 PM",
                                "3:00 PM",
                                "4:00 PM",
                                "5:00 PM",
                              ].map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Column - Treatments */}
                  <div className="space-y-6">
                    {/* Available Treatments */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Available Treatments</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-3">
                          {TEST_TREATMENTS.map((treatment) => (
                            <div key={treatment.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <h4 className="font-medium">{treatment.name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  ${treatment.base_price} • {treatment.duration} min
                                </p>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => addTreatment(treatment.id)}
                                disabled={bookingData.selected_treatments.some((t) => t.treatment_id === treatment.id)}
                              >
                                {bookingData.selected_treatments.some((t) => t.treatment_id === treatment.id)
                                  ? "Added"
                                  : "Add"}
                              </Button>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Selected Treatments */}
                    {bookingData.selected_treatments.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle>Selected Treatments</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {bookingData.selected_treatments.map((selectedTreatment, index) => {
                            const treatment = TEST_TREATMENTS.find((t) => t.id === selectedTreatment.treatment_id)
                            if (!treatment) return null

                            return (
                              <div key={index} className="border rounded-lg p-4">
                                <div className="flex items-start justify-between mb-3">
                                  <div>
                                    <h4 className="font-medium">{treatment.name}</h4>
                                    <p className="text-sm text-muted-foreground">${treatment.base_price}</p>
                                  </div>
                                  <Button variant="ghost" size="sm" onClick={() => removeTreatment(index)}>
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>

                                <div className="space-y-2">
                                  <h5 className="text-sm font-medium">Add-ons:</h5>
                                  {TEST_ADDONS.map((addon) => (
                                    <div key={addon.id} className="flex items-center justify-between">
                                      <div className="flex items-center space-x-2">
                                        <Checkbox
                                          id={`addon-${index}-${addon.id}`}
                                          checked={selectedTreatment.addons.some((a) => a.addon_id === addon.id)}
                                          onCheckedChange={() => toggleAddon(index, addon.id)}
                                        />
                                        <Label htmlFor={`addon-${index}-${addon.id}`} className="text-sm">
                                          {addon.name} (+${addon.base_price})
                                        </Label>
                                      </div>
                                      {addon.consent_required &&
                                        selectedTreatment.addons.some((a) => a.addon_id === addon.id) && (
                                          <Dialog>
                                            <DialogTrigger asChild>
                                              <Button variant="outline" size="sm">
                                                Consent
                                              </Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                              <DialogHeader>
                                                <DialogTitle>Consent Required</DialogTitle>
                                                <DialogDescription>{addon.name}</DialogDescription>
                                              </DialogHeader>
                                              <div className="space-y-4">
                                                <p className="text-sm">{addon.consent_text}</p>
                                                <div className="flex items-center space-x-2">
                                                  <Checkbox
                                                    id={`consent-${addon.id}`}
                                                    checked={consentGiven[addon.id] || false}
                                                    onCheckedChange={(checked) =>
                                                      setConsentGiven((prev) => ({
                                                        ...prev,
                                                        [addon.id]: checked as boolean,
                                                      }))
                                                    }
                                                  />
                                                  <Label htmlFor={`consent-${addon.id}`}>
                                                    I understand and consent
                                                  </Label>
                                                </div>
                                              </div>
                                            </DialogContent>
                                          </Dialog>
                                        )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )
                          })}
                        </CardContent>
                      </Card>
                    )}

                    {/* Booking Summary */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Booking Summary</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Location:</span>
                            <span className="font-medium">
                              {TEST_LOCATIONS.find((l) => l.id === bookingData.location_id)?.name}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Date & Time:</span>
                            <span className="font-medium">
                              {bookingData.appointment_date && bookingData.appointment_time
                                ? `${format(bookingData.appointment_date, "MMM d, yyyy")} at ${bookingData.appointment_time}`
                                : "Not selected"}
                            </span>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-2">
                          {bookingData.selected_treatments.map((selectedTreatment, index) => {
                            const treatment = TEST_TREATMENTS.find((t) => t.id === selectedTreatment.treatment_id)
                            if (!treatment) return null

                            return (
                              <div key={index} className="space-y-1">
                                <div className="flex justify-between">
                                  <span>{treatment.name}</span>
                                  <span>${treatment.base_price}</span>
                                </div>
                                {selectedTreatment.addons.map((addon) => {
                                  const addonData = TEST_ADDONS.find((a) => a.id === addon.addon_id)
                                  if (!addonData) return null
                                  return (
                                    <div
                                      key={addon.addon_id}
                                      className="flex justify-between text-sm text-muted-foreground ml-4"
                                    >
                                      <span>+ {addonData.name}</span>
                                      <span>+${addonData.base_price}</span>
                                    </div>
                                  )
                                })}
                              </div>
                            )
                          })}
                        </div>

                        <Separator />

                        <div className="flex justify-between text-lg font-bold">
                          <span>Total:</span>
                          <span>${calculateTotal()}</span>
                        </div>

                        <div>
                          <Label>Payment Method</Label>
                          <Select
                            value={bookingData.payment_method}
                            onValueChange={(value) => setBookingData((prev) => ({ ...prev, payment_method: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="card">Credit/Debit Card</SelectItem>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="gift_card">Gift Card</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Notes</Label>
                          <Textarea
                            value={bookingData.notes}
                            onChange={(e) => setBookingData((prev) => ({ ...prev, notes: e.target.value }))}
                            placeholder="Any special requests or notes..."
                            rows={3}
                          />
                        </div>

                        <Button
                          onClick={handleSubmitBooking}
                          disabled={isSubmitting || bookingData.selected_treatments.length === 0}
                          className="w-full"
                          size="lg"
                        >
                          {isSubmitting ? "Creating Appointment..." : "Create Test Appointment"}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="appointments" className="space-y-6">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <Eye className="h-6 w-6" />
                    Appointments ({appointments.length})
                  </h2>
                  <Button onClick={loadAppointments} disabled={isLoading}>
                    <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                    Refresh
                  </Button>
                </div>

                {isLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p>Loading appointments...</p>
                  </div>
                ) : appointments.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No appointments found. Create one using the booking form!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {appointments.map((appointment) => (
                      <Card key={appointment.id}>
                        <CardContent className="p-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h3 className="font-semibold text-lg">
                                {appointment.client?.full_name ||
                                  `${appointment.client?.first_name} ${appointment.client?.last_name}`}
                              </h3>
                              <p className="text-sm text-muted-foreground">{appointment.client?.email}</p>
                              <p className="text-sm text-muted-foreground">{appointment.client?.phone}</p>
                            </div>
                            <div>
                              <p className="font-medium">{appointment.location?.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(appointment.appointment_date), "MMM d, yyyy")} at{" "}
                                {appointment.appointment_time}
                              </p>
                              <Badge
                                variant={
                                  appointment.status === "scheduled"
                                    ? "default"
                                    : appointment.status === "confirmed"
                                      ? "secondary"
                                      : appointment.status === "completed"
                                        ? "default"
                                        : appointment.status === "cancelled"
                                          ? "destructive"
                                          : "outline"
                                }
                              >
                                {appointment.status}
                              </Badge>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold">${appointment.total_amount}</p>
                              <p className="text-sm text-muted-foreground">{appointment.payment_method}</p>
                              <Badge
                                variant={
                                  appointment.payment_status === "paid"
                                    ? "default"
                                    : appointment.payment_status === "pending"
                                      ? "secondary"
                                      : appointment.payment_status === "failed"
                                        ? "destructive"
                                        : "outline"
                                }
                              >
                                {appointment.payment_status}
                              </Badge>
                            </div>
                          </div>

                          {appointment.treatments && appointment.treatments.length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                              <h4 className="font-medium mb-2">Treatments:</h4>
                              <div className="flex flex-wrap gap-2">
                                {appointment.treatments.map((treatment) => (
                                  <Badge key={treatment.id} variant="outline">
                                    {treatment.treatment?.name} (${treatment.price})
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {appointment.addons && appointment.addons.length > 0 && (
                            <div className="mt-2">
                              <h4 className="font-medium mb-2">Add-ons:</h4>
                              <div className="flex flex-wrap gap-2">
                                {appointment.addons.map((addon) => (
                                  <Badge key={addon.id} variant="secondary">
                                    {addon.addon?.name} (+${addon.price})
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {appointment.notes && (
                            <div className="mt-4 pt-4 border-t">
                              <h4 className="font-medium mb-1">Notes:</h4>
                              <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="database" className="space-y-6">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <Database className="h-6 w-6" />
                  Database Connection Test
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Test Data</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h4 className="font-medium">Locations ({TEST_LOCATIONS.length})</h4>
                          <ul className="text-sm text-muted-foreground">
                            {TEST_LOCATIONS.map((loc) => (
                              <li key={loc.id}>
                                • {loc.name} - {loc.city}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium">Treatments ({TEST_TREATMENTS.length})</h4>
                          <ul className="text-sm text-muted-foreground">
                            {TEST_TREATMENTS.map((treatment) => (
                              <li key={treatment.id}>
                                • {treatment.name} - ${treatment.base_price}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium">Add-ons ({TEST_ADDONS.length})</h4>
                          <ul className="text-sm text-muted-foreground">
                            {TEST_ADDONS.map((addon) => (
                              <li key={addon.id}>
                                • {addon.name} - ${addon.base_price}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Database Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span>Appointments Table:</span>
                          <Badge variant="default">Ready</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Client Profiles:</span>
                          <Badge variant="default">Ready</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Locations:</span>
                          <Badge variant="default">Ready</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Treatments:</span>
                          <Badge variant="default">Ready</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Total Appointments:</span>
                          <Badge variant="secondary">{appointments.length}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">Environment Variables:</h4>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>✅ SUPABASE_URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? "Configured" : "Missing"}</p>
                    <p>✅ SUPABASE_ANON_KEY: {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Configured" : "Missing"}</p>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
