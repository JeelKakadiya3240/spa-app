"use client"

import React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Loader2,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  User,
  FileText,
  Heart,
  Shield,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Clock,
  Plus,
} from "lucide-react"
import {
  getAllTreatments,
  getTreatmentAddons,
  findClientByContact,
  createClient,
  createFirstVisitForm,
  completeFirstVisitForm,
} from "@/lib/treatments"

interface FirstVisitFormProps {
  locationId: string
  staffMemberId: string
  onComplete?: (formData: any) => void
}

const steps = [
  { id: 1, name: "Treatment", icon: FileText, shortName: "Treatment" },
  { id: 2, name: "Client Info", icon: User, shortName: "Client" },
  { id: 3, name: "Medical", icon: Heart, shortName: "Medical" },
  { id: 4, name: "Preferences", icon: Shield, shortName: "Prefs" },
  { id: 5, name: "Consent", icon: Check, shortName: "Sign" },
]

export function FirstVisitForm({ locationId, staffMemberId, onComplete }: FirstVisitFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formId, setFormId] = useState<string | null>(null)

  // Data from API
  const [treatments, setTreatments] = useState<any[]>([])
  const [addons, setAddons] = useState<any[]>([])
  const [loadingData, setLoadingData] = useState(true)

  // Form state
  const [selectedTreatment, setSelectedTreatment] = useState<any>(null)
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])
  const [existingClient, setExistingClient] = useState<any>(null)
  const [clientId, setClientId] = useState<string | null>(null)

  // Client data
  const [clientData, setClientData] = useState({
    email: "",
    phone: "",
    first_name: "",
    last_name: "",
    date_of_birth: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  })

  // Medical data
  const [medicalData, setMedicalData] = useState({
    medical_conditions: "",
    medications: "",
    allergies: "",
    previous_treatments: "",
    is_pregnant: false,
    is_nursing: false,
    has_allergies: false,
  })

  // Preferences
  const [preferencesData, setPreferencesData] = useState({
    skin_concerns: "",
    treatment_goals: "",
    communication_preference: "email",
    marketing_consent: false,
  })

  // Consent
  const [consentData, setConsentData] = useState({
    consent_given: false,
    consent_signature: "",
    terms_accepted: false,
    privacy_accepted: false,
  })

  const [totalAmount, setTotalAmount] = useState(0)

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setLoadingData(true)

      // Load treatments
      const treatmentsResult = await getAllTreatments()
      if (treatmentsResult.success) {
        setTreatments(treatmentsResult.treatments || [])
      } else {
        console.error("Failed to load treatments:", treatmentsResult.error)
      }
    } catch (error) {
      console.error("Error loading initial data:", error)
    } finally {
      setLoadingData(false)
    }
  }

  // Load addons when treatment is selected
  useEffect(() => {
    if (selectedTreatment) {
      loadTreatmentAddons()
    }
  }, [selectedTreatment])

  const loadTreatmentAddons = async () => {
    if (!selectedTreatment) return

    try {
      const addonsResult = await getTreatmentAddons(selectedTreatment.id)
      if (addonsResult.success) {
        setAddons(addonsResult.data || [])
      } else {
        console.error("Failed to load addons:", addonsResult.error)
        // Use fallback addons for demo
        setAddons([
          { id: "1", name: "LED Add-on", description: "Additional LED therapy", price: 50, duration_minutes: 15 },
          { id: "2", name: "Serum Boost", description: "Premium serum application", price: 75, duration_minutes: 10 },
          {
            id: "3",
            name: "Lymphatic Massage",
            description: "Facial lymphatic drainage",
            price: 60,
            duration_minutes: 20,
          },
        ])
      }
    } catch (error) {
      console.error("Error loading addons:", error)
    }
  }

  // Calculate total when treatment or addons change
  useEffect(() => {
    let total = selectedTreatment?.base_price || 0
    selectedAddons.forEach((addonId) => {
      const addon = addons.find((a) => a.id === addonId)
      if (addon) {
        total += addon.price
      }
    })
    setTotalAmount(total)
  }, [selectedTreatment, selectedAddons, addons])

  // Check for existing client
  const checkExistingClient = async () => {
    if (!clientData.email && !clientData.phone) return

    try {
      const result = await findClientByContact(clientData.email, clientData.phone)
      if (result.success && result.client) {
        setExistingClient(result.client)
        setClientId(result.client.id)
        // Pre-fill form with existing client data
        setClientData({
          ...clientData,
          first_name: result.client.first_name || clientData.first_name,
          last_name: result.client.last_name || clientData.last_name,
          phone: result.client.phone || clientData.phone,
          date_of_birth: result.client.date_of_birth || clientData.date_of_birth,
          address: result.client.address || clientData.address,
          city: result.client.city || clientData.city,
          state: result.client.state || clientData.state,
          zip_code: result.client.zip_code || clientData.zip_code,
        })
      } else {
        setExistingClient(null)
        setClientId(null)
      }
    } catch (error) {
      console.error("Error checking existing client:", error)
    }
  }

  const handleNext = async () => {
    setError(null)

    // Validation
    if (currentStep === 1 && !selectedTreatment) {
      setError("Please select a treatment")
      return
    }

    if (currentStep === 2) {
      if (!clientData.email || !clientData.first_name || !clientData.last_name) {
        setError("Please fill in required client information")
        return
      }
      await checkExistingClient()
    }

    if (currentStep === 5) {
      if (
        !consentData.consent_given ||
        !consentData.terms_accepted ||
        !consentData.privacy_accepted ||
        !consentData.consent_signature
      ) {
        setError("Please complete all consent requirements")
        return
      }
      await handleSubmit()
      return
    }

    setCurrentStep(currentStep + 1)
  }

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1)
    setError(null)
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      let finalClientId = clientId

      // Create client if new
      if (!finalClientId) {
        const clientResult = await createClient({
          ...clientData,
          status: "lead", // First visit clients are always leads
        })

        if (clientResult.success) {
          finalClientId = clientResult.data.id
        } else {
          throw new Error(clientResult.error || "Failed to create client")
        }
      }

      // Create first visit form
      const formData = {
        client_id: finalClientId,
        location_id: locationId,
        treatment_id: selectedTreatment.id,
        staff_member_id: staffMemberId,

        // Medical Information
        is_pregnant: medicalData.is_pregnant,
        is_nursing: medicalData.is_nursing,
        has_allergies: medicalData.has_allergies,
        allergies_description: medicalData.allergies,
        current_medications: medicalData.medications,
        medical_notes: medicalData.medical_conditions,

        // Treatment Information
        treatment_goals: preferencesData.treatment_goals,
        previous_treatments: medicalData.previous_treatments,
        skin_concerns: preferencesData.skin_concerns,

        // Selected add-ons
        selected_addons: selectedAddons,
        total_amount: totalAmount,

        // Consent
        consent_signed: consentData.consent_given,
        consent_signature: consentData.consent_signature,

        // Client status at time of form (always lead for first visit)
        client_status_at_time: "lead",
      }

      const formResult = await createFirstVisitForm(formData)
      if (formResult.success) {
        setFormId(formResult.form.id)

        // Complete the form
        const completeResult = await completeFirstVisitForm(formResult.form.id)
        if (completeResult.success) {
          onComplete?.({
            id: formResult.form.id,
            client: {
              first_name: clientData.first_name,
              last_name: clientData.last_name,
            },
            treatment: selectedTreatment,
            addons: selectedAddons.map((id) => addons.find((a) => a.id === id)).filter(Boolean),
            total: totalAmount,
            location_id: locationId,
            staff_member_id: staffMemberId,
          })
        } else {
          throw new Error(completeResult.error || "Failed to complete form")
        }
      } else {
        throw new Error(formResult.error || "Failed to create form")
      }
    } catch (err: any) {
      console.error("Form submission error:", err)
      setError(err.message || "Failed to submit form")
    } finally {
      setLoading(false)
    }
  }

  const progress = (currentStep / steps.length) * 100

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            {/* Treatment Selection */}
            <div>
              <Label className="text-base font-medium mb-4 block">Select Treatment</Label>
              {loadingData ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading treatments...</span>
                </div>
              ) : (
                <div className="grid gap-4">
                  {treatments.map((treatment) => (
                    <Card
                      key={treatment.id}
                      className={`cursor-pointer transition-all touch-manipulation ${
                        selectedTreatment?.id === treatment.id
                          ? "ring-2 ring-blue-500 bg-blue-50 border-blue-200"
                          : "hover:shadow-md active:scale-[0.98]"
                      }`}
                      onClick={() => setSelectedTreatment(treatment)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-lg leading-tight">{treatment.name}</h3>
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{treatment.description}</p>
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                <span>{treatment.duration_minutes} min</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Badge variant="secondary" className="text-base font-semibold px-3 py-1">
                              ${treatment.base_price}
                            </Badge>
                            {selectedTreatment?.id === treatment.id && (
                              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                <Check className="h-4 w-4 text-white" />
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Add-ons - Always show for first visit forms */}
            {selectedTreatment && (
              <div>
                <Label className="text-base font-medium mb-4 block">
                  Available Add-ons{" "}
                  <Badge variant="outline" className="ml-2">
                    First Visit Special
                  </Badge>
                </Label>
                <p className="text-sm text-gray-600 mb-4">
                  Add-on services are available for first-time clients. These can enhance your treatment experience.
                </p>
                {addons.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Plus className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No add-ons available for this treatment</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addons.map((addon) => (
                      <Card
                        key={addon.id}
                        className={`cursor-pointer transition-all touch-manipulation ${
                          selectedAddons.includes(addon.id)
                            ? "ring-2 ring-green-500 bg-green-50 border-green-200"
                            : "hover:shadow-sm active:scale-[0.98]"
                        }`}
                        onClick={() => {
                          if (selectedAddons.includes(addon.id)) {
                            setSelectedAddons(selectedAddons.filter((id) => id !== addon.id))
                          } else {
                            setSelectedAddons([...selectedAddons, addon.id])
                          }
                        }}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-6 h-6 rounded border-2 flex items-center justify-center ${
                                selectedAddons.includes(addon.id) ? "bg-green-500 border-green-500" : "border-gray-300"
                              }`}
                            >
                              {selectedAddons.includes(addon.id) && <Check className="h-4 w-4 text-white" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium">{addon.name}</h4>
                              <p className="text-sm text-gray-600">{addon.description}</p>
                            </div>
                            <div className="flex flex-col items-end text-sm">
                              <span className="font-semibold">${addon.price}</span>
                              <span className="text-gray-500">{addon.duration_minutes} min</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Total - Sticky on mobile */}
            {selectedTreatment && (
              <div className="sticky bottom-0 bg-white border-t p-4 -mx-4 -mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium">Total Amount:</span>
                  <span className="text-2xl font-bold text-blue-600">${totalAmount}</span>
                </div>
                {selectedAddons.length > 0 && (
                  <div className="text-sm text-gray-600 mt-2">
                    Base treatment: ${selectedTreatment.base_price} + Add-ons: $
                    {selectedAddons.reduce((sum, addonId) => {
                      const addon = addons.find((a) => a.id === addonId)
                      return sum + (addon?.price || 0)
                    }, 0)}
                  </div>
                )}
              </div>
            )}
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            {/* Existing Client Alert */}
            {existingClient && (
              <Alert className="border-amber-200 bg-amber-50">
                <User className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  <div className="space-y-2">
                    <p className="font-medium">Returning Client Detected: {existingClient.first_name}!</p>
                    <div className="flex flex-wrap gap-2 text-sm">
                      <Badge variant="outline" className="bg-white">
                        {existingClient.status}
                      </Badge>
                      <Badge variant="outline" className="bg-white">
                        {existingClient.total_visits} previous visits
                      </Badge>
                    </div>
                    <p className="text-sm">
                      Note: This client will still be treated as a lead for this first visit form and can receive add-on
                      services.
                    </p>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Contact Information */}
            <div>
              <Label className="text-base font-medium mb-4 block">Contact Information</Label>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium mb-2 block">
                    Email Address *
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      value={clientData.email}
                      onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                      onBlur={checkExistingClient}
                      placeholder="your@email.com"
                      className="pl-10 h-12 text-base"
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium mb-2 block">
                    Phone Number
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="phone"
                      type="tel"
                      value={clientData.phone}
                      onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                      onBlur={checkExistingClient}
                      placeholder="(555) 123-4567"
                      className="pl-10 h-12 text-base"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Personal Information */}
            <div>
              <Label className="text-base font-medium mb-4 block">Personal Information</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name" className="text-sm font-medium mb-2 block">
                    First Name *
                  </Label>
                  <Input
                    id="first_name"
                    value={clientData.first_name}
                    onChange={(e) => setClientData({ ...clientData, first_name: e.target.value })}
                    placeholder="John"
                    className="h-12 text-base"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="last_name" className="text-sm font-medium mb-2 block">
                    Last Name *
                  </Label>
                  <Input
                    id="last_name"
                    value={clientData.last_name}
                    onChange={(e) => setClientData({ ...clientData, last_name: e.target.value })}
                    placeholder="Doe"
                    className="h-12 text-base"
                    required
                  />
                </div>
              </div>
              <div className="mt-4">
                <Label htmlFor="date_of_birth" className="text-sm font-medium mb-2 block">
                  Date of Birth
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={clientData.date_of_birth}
                    onChange={(e) => setClientData({ ...clientData, date_of_birth: e.target.value })}
                    className="pl-10 h-12 text-base"
                  />
                </div>
              </div>
            </div>

            {/* Address - Collapsible on mobile */}
            <details className="group">
              <summary className="cursor-pointer list-none">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">Address Information</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-500 transition-transform group-open:rotate-90" />
                </div>
              </summary>
              <div className="mt-4 space-y-4">
                <div>
                  <Label htmlFor="address" className="text-sm font-medium mb-2 block">
                    Address
                  </Label>
                  <Input
                    id="address"
                    value={clientData.address}
                    onChange={(e) => setClientData({ ...clientData, address: e.target.value })}
                    placeholder="123 Main St"
                    className="h-12 text-base"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="city" className="text-sm font-medium mb-2 block">
                      City
                    </Label>
                    <Input
                      id="city"
                      value={clientData.city}
                      onChange={(e) => setClientData({ ...clientData, city: e.target.value })}
                      placeholder="City"
                      className="h-12 text-base"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state" className="text-sm font-medium mb-2 block">
                      State
                    </Label>
                    <Select
                      value={clientData.state}
                      onValueChange={(value) => setClientData({ ...clientData, state: value })}
                    >
                      <SelectTrigger className="h-12 text-base">
                        <SelectValue placeholder="State" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CA">California</SelectItem>
                        <SelectItem value="NY">New York</SelectItem>
                        <SelectItem value="TX">Texas</SelectItem>
                        <SelectItem value="FL">Florida</SelectItem>
                        <SelectItem value="HI">Hawaii</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="zip_code" className="text-sm font-medium mb-2 block">
                      ZIP
                    </Label>
                    <Input
                      id="zip_code"
                      value={clientData.zip_code}
                      onChange={(e) => setClientData({ ...clientData, zip_code: e.target.value })}
                      placeholder="12345"
                      className="h-12 text-base"
                    />
                  </div>
                </div>
              </div>
            </details>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            {/* Quick Medical Checkboxes */}
            <div>
              <Label className="text-base font-medium mb-4 block">Quick Medical Check</Label>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Checkbox
                    id="is_pregnant"
                    checked={medicalData.is_pregnant}
                    onCheckedChange={(checked) => setMedicalData({ ...medicalData, is_pregnant: checked as boolean })}
                    className="h-5 w-5"
                  />
                  <Label htmlFor="is_pregnant" className="text-base font-medium cursor-pointer">
                    Currently pregnant
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Checkbox
                    id="is_nursing"
                    checked={medicalData.is_nursing}
                    onCheckedChange={(checked) => setMedicalData({ ...medicalData, is_nursing: checked as boolean })}
                    className="h-5 w-5"
                  />
                  <Label htmlFor="is_nursing" className="text-base font-medium cursor-pointer">
                    Currently nursing
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <Checkbox
                    id="has_allergies"
                    checked={medicalData.has_allergies}
                    onCheckedChange={(checked) => setMedicalData({ ...medicalData, has_allergies: checked as boolean })}
                    className="h-5 w-5"
                  />
                  <Label htmlFor="has_allergies" className="text-base font-medium cursor-pointer">
                    Have known allergies
                  </Label>
                </div>
              </div>
            </div>

            {/* Medical Details */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="medical_conditions" className="text-sm font-medium mb-2 block">
                  Medical Conditions
                </Label>
                <Textarea
                  id="medical_conditions"
                  placeholder="List any medical conditions, surgeries, or health issues..."
                  value={medicalData.medical_conditions}
                  onChange={(e) => setMedicalData({ ...medicalData, medical_conditions: e.target.value })}
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
              <div>
                <Label htmlFor="medications" className="text-sm font-medium mb-2 block">
                  Current Medications
                </Label>
                <Textarea
                  id="medications"
                  placeholder="List medications, supplements, and vitamins..."
                  value={medicalData.medications}
                  onChange={(e) => setMedicalData({ ...medicalData, medications: e.target.value })}
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
              {medicalData.has_allergies && (
                <div>
                  <Label htmlFor="allergies" className="text-sm font-medium mb-2 block">
                    Allergies Details
                  </Label>
                  <Textarea
                    id="allergies"
                    placeholder="Describe your allergies in detail..."
                    value={medicalData.allergies}
                    onChange={(e) => setMedicalData({ ...medicalData, allergies: e.target.value })}
                    rows={3}
                    className="text-base resize-none"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="previous_treatments" className="text-sm font-medium mb-2 block">
                  Previous Aesthetic Treatments
                </Label>
                <Textarea
                  id="previous_treatments"
                  placeholder="Describe any previous treatments or procedures..."
                  value={medicalData.previous_treatments}
                  onChange={(e) => setMedicalData({ ...medicalData, previous_treatments: e.target.value })}
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="skin_concerns" className="text-sm font-medium mb-2 block">
                  Primary Skin Concerns
                </Label>
                <Textarea
                  id="skin_concerns"
                  placeholder="What are your main skin concerns?"
                  value={preferencesData.skin_concerns}
                  onChange={(e) => setPreferencesData({ ...preferencesData, skin_concerns: e.target.value })}
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
              <div>
                <Label htmlFor="treatment_goals" className="text-sm font-medium mb-2 block">
                  Treatment Goals
                </Label>
                <Textarea
                  id="treatment_goals"
                  placeholder="What do you hope to achieve?"
                  value={preferencesData.treatment_goals}
                  onChange={(e) => setPreferencesData({ ...preferencesData, treatment_goals: e.target.value })}
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
            </div>

            <div>
              <Label className="text-base font-medium mb-4 block">Communication Preferences</Label>
              <RadioGroup
                value={preferencesData.communication_preference}
                onValueChange={(value) => setPreferencesData({ ...preferencesData, communication_preference: value })}
                className="space-y-3"
              >
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <RadioGroupItem value="email" id="email-pref" className="h-5 w-5" />
                  <Label htmlFor="email-pref" className="text-base cursor-pointer">
                    Email
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <RadioGroupItem value="phone" id="phone-pref" className="h-5 w-5" />
                  <Label htmlFor="phone-pref" className="text-base cursor-pointer">
                    Phone Call
                  </Label>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <RadioGroupItem value="text" id="text-pref" className="h-5 w-5" />
                  <Label htmlFor="text-pref" className="text-base cursor-pointer">
                    Text Message
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
              <Checkbox
                id="marketing_consent"
                checked={preferencesData.marketing_consent}
                onCheckedChange={(checked) =>
                  setPreferencesData({ ...preferencesData, marketing_consent: checked as boolean })
                }
                className="h-5 w-5"
              />
              <Label htmlFor="marketing_consent" className="text-base cursor-pointer">
                Send me promotional offers and updates
              </Label>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-6">
            {/* Treatment Summary */}
            <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Treatment Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Client:</span>
                  <span>
                    {clientData.first_name} {clientData.last_name}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-medium">Treatment:</span>
                  <span>{selectedTreatment?.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-medium">Duration:</span>
                  <span>
                    {(selectedTreatment?.duration_minutes || 0) +
                      selectedAddons.reduce((sum, addonId) => {
                        const addon = addons.find((a) => a.id === addonId)
                        return sum + (addon?.duration_minutes || 0)
                      }, 0)}{" "}
                    minutes
                  </span>
                </div>
                {selectedAddons.length > 0 && (
                  <div className="flex justify-between items-start">
                    <span className="font-medium">Add-ons:</span>
                    <div className="text-right">
                      {selectedAddons.map((addonId) => {
                        const addon = addons.find((a) => a.id === addonId)
                        return addon ? (
                          <div key={addonId} className="text-sm">
                            {addon.name} (+${addon.price})
                          </div>
                        ) : null
                      })}
                    </div>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between items-center text-lg font-bold text-blue-600">
                  <span>Total Amount:</span>
                  <span>${totalAmount}</span>
                </div>
              </CardContent>
            </Card>

            {/* Consent Checkboxes */}
            <div className="space-y-4">
              <div className="flex items-start space-x-3 p-4 border rounded-lg">
                <Checkbox
                  id="terms_accepted"
                  checked={consentData.terms_accepted}
                  onCheckedChange={(checked) => setConsentData({ ...consentData, terms_accepted: checked as boolean })}
                  className="h-5 w-5 mt-0.5"
                />
                <Label htmlFor="terms_accepted" className="text-sm leading-relaxed cursor-pointer">
                  I have read and agree to the terms and conditions of treatment. I understand the risks, benefits, and
                  alternatives to the proposed treatment.
                </Label>
              </div>

              <div className="flex items-start space-x-3 p-4 border rounded-lg">
                <Checkbox
                  id="privacy_accepted"
                  checked={consentData.privacy_accepted}
                  onCheckedChange={(checked) =>
                    setConsentData({ ...consentData, privacy_accepted: checked as boolean })
                  }
                  className="h-5 w-5 mt-0.5"
                />
                <Label htmlFor="privacy_accepted" className="text-sm leading-relaxed cursor-pointer">
                  I acknowledge the privacy policy and consent to the collection and use of my personal information.
                </Label>
              </div>

              <div className="flex items-start space-x-3 p-4 border rounded-lg">
                <Checkbox
                  id="consent_given"
                  checked={consentData.consent_given}
                  onCheckedChange={(checked) => setConsentData({ ...consentData, consent_given: checked as boolean })}
                  className="h-5 w-5 mt-0.5"
                />
                <Label htmlFor="consent_given" className="text-sm leading-relaxed cursor-pointer">
                  I give my informed consent for the treatment and acknowledge that no guarantee has been made regarding
                  the outcome.
                </Label>
              </div>
            </div>

            {/* Digital Signature */}
            <div>
              <Label htmlFor="consent_signature" className="text-base font-medium mb-2 block">
                Digital Signature *
              </Label>
              <Input
                id="consent_signature"
                placeholder="Type your full name as your digital signature"
                value={consentData.consent_signature}
                onChange={(e) => setConsentData({ ...consentData, consent_signature: e.target.value })}
                className="h-12 text-base font-medium"
                required
              />
              <p className="text-xs text-gray-500 mt-2">
                By typing your name above, you are providing your digital signature and consent.
              </p>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  if (loadingData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading first visit form...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-safe">
      {/* Mobile-optimized header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          {/* Progress bar */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <h1 className="text-lg font-semibold">First Visit Form</h1>
              <span className="text-sm text-gray-500">
                {currentStep} of {steps.length}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Step indicators - Mobile optimized */}
          <div className="flex justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon
              const isActive = currentStep === step.id
              const isCompleted = currentStep > step.id

              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : isCompleted
                          ? "bg-green-600 text-white"
                          : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <span
                    className={`text-xs mt-1 font-medium ${
                      isActive ? "text-blue-600" : isCompleted ? "text-green-600" : "text-gray-500"
                    }`}
                  >
                    {step.shortName}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Form content */}
      <div className="max-w-4xl mx-auto p-4 pb-24">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card className="border-0 shadow-sm bg-white">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-xl">
              {React.createElement(steps[currentStep - 1].icon, { className: "h-5 w-5" })}
              {steps[currentStep - 1].name}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mr-3" />
                <span className="text-lg">Processing form...</span>
              </div>
            ) : (
              renderStepContent()
            )}
          </CardContent>
        </Card>
      </div>

      {/* Fixed bottom navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 safe-area-pb">
        <div className="max-w-4xl mx-auto flex justify-between gap-4">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1 || loading}
            className="flex-1 h-12 text-base font-medium bg-transparent"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <Button onClick={handleNext} disabled={loading} className="flex-1 h-12 text-base font-medium">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : currentStep === 5 ? (
              <>
                Complete Form
                <Check className="h-4 w-4 ml-2" />
              </>
            ) : (
              <>
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
