"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { CheckCircle, CreditCard, User, AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react"

interface Package {
  id: string
  name: string
  description: string
  total_sessions: number
  price: number
  validity_months: number
  treatments: Array<{
    name: string
    quantity: number
    duration: number
  }>
  location_id: string
  location_name: string
}

interface Client {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
}

interface PackagePurchaseFlowProps {
  isOpen: boolean
  onClose: () => void
  clientId?: string
  locationId: string
  onPurchaseComplete: (purchaseData: any) => void
}

type Step = "client-selection" | "package-selection" | "payment-details" | "confirmation"

export function PackagePurchaseFlow({
  isOpen,
  onClose,
  clientId,
  locationId,
  onPurchaseComplete,
}: PackagePurchaseFlowProps) {
  const [currentStep, setCurrentStep] = useState<Step>("client-selection")
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null)
  const [availablePackages, setAvailablePackages] = useState<Package[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [paymentMethod, setPaymentMethod] = useState<string>("")
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [notes, setNotes] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Initialize flow
  useEffect(() => {
    if (isOpen) {
      if (clientId) {
        // If client is pre-selected, load client data and skip to package selection
        loadClientData(clientId)
        setCurrentStep("package-selection")
      } else {
        // Start with client selection
        setCurrentStep("client-selection")
        loadClients()
      }
      loadAvailablePackages()
    } else {
      // Reset when dialog closes
      resetFlow()
    }
  }, [isOpen, clientId, locationId])

  const resetFlow = () => {
    setCurrentStep("client-selection")
    setSelectedClient(null)
    setSelectedPackage(null)
    setPaymentMethod("")
    setPaymentAmount(0)
    setNotes("")
    setError(null)
  }

  const loadClients = async () => {
    try {
      // Mock data - replace with actual API call
      const mockClients: Client[] = [
        {
          id: "1",
          first_name: "Sarah",
          last_name: "Johnson",
          email: "sarah.johnson@email.com",
          phone: "(555) 123-4567",
        },
        {
          id: "2",
          first_name: "Michael",
          last_name: "Chen",
          email: "michael.chen@email.com",
          phone: "(555) 234-5678",
        },
        {
          id: "3",
          first_name: "Emma",
          last_name: "Davis",
          email: "emma.davis@email.com",
          phone: "(555) 345-6789",
        },
      ]
      setClients(mockClients)
    } catch (err) {
      setError("Failed to load clients")
    }
  }

  const loadClientData = async (id: string) => {
    try {
      // Mock data - replace with actual API call
      const mockClient: Client = {
        id: id,
        first_name: "Sarah",
        last_name: "Johnson",
        email: "sarah.johnson@email.com",
        phone: "(555) 123-4567",
      }
      setSelectedClient(mockClient)
    } catch (err) {
      setError("Failed to load client data")
    }
  }

  const loadAvailablePackages = async () => {
    try {
      // Mock data - replace with actual API call
      const mockPackages: Package[] = [
        {
          id: "1",
          name: "Wellness Essentials Package",
          description: "Perfect starter package for new clients focusing on skin health and relaxation",
          total_sessions: 10,
          price: 1200,
          validity_months: 6,
          treatments: [
            { name: "Facial Treatment", quantity: 4, duration: 60 },
            { name: "Massage Therapy", quantity: 4, duration: 90 },
            { name: "Skin Consultation", quantity: 2, duration: 30 },
          ],
          location_id: locationId,
          location_name: "Downtown Spa",
        },
        {
          id: "2",
          name: "Advanced Skin Care Series",
          description: "Comprehensive package for clients with specific skin concerns",
          total_sessions: 8,
          price: 1600,
          validity_months: 4,
          treatments: [
            { name: "Chemical Peel", quantity: 3, duration: 45 },
            { name: "Microdermabrasion", quantity: 3, duration: 60 },
            { name: "LED Light Therapy", quantity: 2, duration: 30 },
          ],
          location_id: locationId,
          location_name: "Downtown Spa",
        },
        {
          id: "3",
          name: "Laser Treatment Series",
          description: "Specialized package for laser hair removal treatments",
          total_sessions: 6,
          price: 900,
          validity_months: 8,
          treatments: [{ name: "Laser Hair Removal", quantity: 6, duration: 45 }],
          location_id: locationId,
          location_name: "Downtown Spa",
        },
      ]
      setAvailablePackages(mockPackages)
    } catch (err) {
      setError("Failed to load packages")
    }
  }

  const handleClientSelect = (client: Client) => {
    setSelectedClient(client)
    setCurrentStep("package-selection")
  }

  const handlePackageSelect = (pkg: Package) => {
    setSelectedPackage(pkg)
    setPaymentAmount(pkg.price)
    setCurrentStep("payment-details")
  }

  const handlePurchaseComplete = async () => {
    if (!selectedClient || !selectedPackage) return

    try {
      setLoading(true)
      setError(null)

      const purchaseData = {
        client_id: selectedClient.id,
        package_id: selectedPackage.id,
        location_id: locationId,
        payment_method: paymentMethod,
        amount_paid: paymentAmount,
        notes: notes,
        purchased_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + selectedPackage.validity_months * 30 * 24 * 60 * 60 * 1000).toISOString(),
      }

      // Mock API call - replace with actual implementation
      await new Promise((resolve) => setTimeout(resolve, 2000))

      setCurrentStep("confirmation")

      // Call parent callback after a short delay to show confirmation
      setTimeout(() => {
        onPurchaseComplete(purchaseData)
        onClose()
      }, 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete purchase")
    } finally {
      setLoading(false)
    }
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case "client-selection":
        return "Select Client"
      case "package-selection":
        return "Choose Package"
      case "payment-details":
        return "Payment Details"
      case "confirmation":
        return "Purchase Complete"
      default:
        return ""
    }
  }

  const canProceedToNext = () => {
    switch (currentStep) {
      case "client-selection":
        return selectedClient !== null
      case "package-selection":
        return selectedPackage !== null
      case "payment-details":
        return paymentMethod !== "" && paymentAmount > 0
      default:
        return false
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            {getStepTitle()}
          </DialogTitle>
          <DialogDescription>
            {currentStep === "client-selection" && "Select the client who will receive this package"}
            {currentStep === "package-selection" && "Choose the best package for this client"}
            {currentStep === "payment-details" && "Complete the payment information"}
            {currentStep === "confirmation" && "Package purchase has been completed successfully"}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Step 1: Client Selection */}
        {currentStep === "client-selection" && (
          <div className="space-y-4">
            <div className="grid gap-3">
              {clients.map((client) => (
                <Card
                  key={client.id}
                  className={`cursor-pointer transition-colors ${
                    selectedClient?.id === client.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                  }`}
                  onClick={() => handleClientSelect(client)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">
                            {client.first_name} {client.last_name}
                          </p>
                          <p className="text-sm text-muted-foreground">{client.email}</p>
                          <p className="text-sm text-muted-foreground">{client.phone}</p>
                        </div>
                      </div>
                      {selectedClient?.id === client.id && <CheckCircle className="h-5 w-5 text-primary" />}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Package Selection */}
        {currentStep === "package-selection" && selectedClient && (
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Selected Client:</p>
              <p className="font-medium">
                {selectedClient.first_name} {selectedClient.last_name}
              </p>
            </div>

            <div className="grid gap-4">
              {availablePackages.map((pkg) => (
                <Card
                  key={pkg.id}
                  className={`cursor-pointer transition-colors ${
                    selectedPackage?.id === pkg.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                  }`}
                  onClick={() => handlePackageSelect(pkg)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{pkg.name}</CardTitle>
                        <CardDescription className="mt-1">{pkg.description}</CardDescription>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">${pkg.price.toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground">{pkg.total_sessions} sessions</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Validity Period</p>
                          <p className="font-medium">{pkg.validity_months} months</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Price per Session</p>
                          <p className="font-medium">${Math.round(pkg.price / pkg.total_sessions)}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-medium mb-2">Included Treatments:</p>
                        <div className="flex flex-wrap gap-2">
                          {pkg.treatments.map((treatment, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {treatment.name} ({treatment.quantity}x)
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Payment Details */}
        {currentStep === "payment-details" && selectedClient && selectedPackage && (
          <div className="space-y-6">
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Client:</p>
                  <p className="font-medium">
                    {selectedClient.first_name} {selectedClient.last_name}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Package:</p>
                  <p className="font-medium">{selectedPackage.name}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="payment-method">Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="card">Credit/Debit Card</SelectItem>
                      <SelectItem value="bank-transfer">Bank Transfer</SelectItem>
                      <SelectItem value="payment-plan">Payment Plan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="payment-amount">Payment Amount</Label>
                  <Input
                    id="payment-amount"
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    min="0"
                    max={selectedPackage.price}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Package price: ${selectedPackage.price.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="Add any notes about this purchase..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>
            </div>

            <Separator />

            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-semibold mb-3">Package Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Package Price:</span>
                  <span>${selectedPackage.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Amount:</span>
                  <span>${paymentAmount.toLocaleString()}</span>
                </div>
                {paymentAmount < selectedPackage.price && (
                  <div className="flex justify-between text-orange-600">
                    <span>Remaining Balance:</span>
                    <span>${(selectedPackage.price - paymentAmount).toLocaleString()}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span>Total Sessions:</span>
                  <span>{selectedPackage.total_sessions}</span>
                </div>
                <div className="flex justify-between">
                  <span>Valid Until:</span>
                  <span>
                    {new Date(
                      Date.now() + selectedPackage.validity_months * 30 * 24 * 60 * 60 * 1000,
                    ).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation */}
        {currentStep === "confirmation" && selectedClient && selectedPackage && (
          <div className="text-center space-y-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-2">Package Purchase Complete!</h3>
              <p className="text-muted-foreground">
                {selectedPackage.name} has been successfully purchased for {selectedClient.first_name}{" "}
                {selectedClient.last_name}
              </p>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg text-left">
              <h4 className="font-semibold mb-3">Purchase Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span>
                    {selectedClient.first_name} {selectedClient.last_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Package:</span>
                  <span>{selectedPackage.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Sessions:</span>
                  <span>{selectedPackage.total_sessions}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount Paid:</span>
                  <span>${paymentAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Method:</span>
                  <span className="capitalize">{paymentMethod.replace("-", " ")}</span>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              The client can now view this package in their account and use sessions for future appointments.
            </p>
          </div>
        )}

        {/* Navigation Buttons */}
        {currentStep !== "confirmation" && (
          <div className="flex justify-between pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                if (currentStep === "package-selection") {
                  setCurrentStep("client-selection")
                } else if (currentStep === "payment-details") {
                  setCurrentStep("package-selection")
                } else {
                  onClose()
                }
              }}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {currentStep === "client-selection" ? "Cancel" : "Back"}
            </Button>

            <Button
              onClick={() => {
                if (currentStep === "client-selection") {
                  setCurrentStep("package-selection")
                } else if (currentStep === "package-selection") {
                  setCurrentStep("payment-details")
                } else if (currentStep === "payment-details") {
                  handlePurchaseComplete()
                }
              }}
              disabled={!canProceedToNext() || loading}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  {currentStep === "payment-details" ? "Complete Purchase" : "Next"}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
