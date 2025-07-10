"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Users,
  Package,
  Calendar,
  TrendingUp,
  User,
  Phone,
  Mail,
  History,
  CreditCard,
  QrCode,
  Search,
  Download,
  UserPlus,
} from "lucide-react"
import { StaffClientLookup } from "@/components/staff-client-lookup"
import { ClientPackageDashboard } from "@/components/client-package-dashboard"
import { PackagePurchaseFlow } from "@/components/package-purchase-flow"
import { createClientProfile, type ClientProfile } from "@/lib/client-auth"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Mock data for demonstration
const mockClients: ClientProfile[] = [
  {
    id: "1",
    email: "sarah.johnson@email.com",
    phone: "5551234567",
    first_name: "Sarah",
    last_name: "Johnson",
    full_name: "Sarah Johnson",
    membership_number: "JSO1234567890",
    qr_code: "QR1234567890",
    date_of_birth: "1990-05-15",
    preferred_location_id: "loc1",
    created_at: "2024-01-15T10:00:00Z",
    updated_at: "2024-03-01T14:30:00Z",
    last_visit: "2024-02-28T11:00:00Z",
    total_visits: 12,
    is_active: true,
  },
  {
    id: "2",
    email: "mike.davis@email.com",
    phone: "5552345678",
    first_name: "Mike",
    last_name: "Davis",
    full_name: "Mike Davis",
    membership_number: "JSO2345678901",
    qr_code: "QR2345678901",
    preferred_location_id: "loc1",
    created_at: "2024-02-01T09:00:00Z",
    updated_at: "2024-03-05T16:00:00Z",
    last_visit: "2024-03-01T15:30:00Z",
    total_visits: 8,
    is_active: true,
  },
  {
    id: "3",
    email: "lisa.chen@email.com",
    phone: "5553456789",
    first_name: "Lisa",
    last_name: "Chen",
    full_name: "Lisa Chen",
    membership_number: "JSO3456789012",
    qr_code: "QR3456789012",
    preferred_location_id: "loc2",
    created_at: "2024-01-10T11:00:00Z",
    updated_at: "2024-02-20T13:00:00Z",
    last_visit: "2024-02-18T10:00:00Z",
    total_visits: 15,
    is_active: true,
  },
]

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientProfile[]>(mockClients)
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(null)
  const [activeTab, setActiveTab] = useState("overview")
  const [showClientPackages, setShowClientPackages] = useState(false)
  const [showPurchaseFlow, setShowPurchaseFlow] = useState(false)
  const [showNewClientForm, setShowNewClientForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // New client form state
  const [newClientData, setNewClientData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    preferred_location_id: "",
  })

  const handleClientSelect = (client: ClientProfile) => {
    setSelectedClient(client)
    setActiveTab("profile")
  }

  const handleViewPackages = (client: ClientProfile) => {
    setSelectedClient(client)
    setShowClientPackages(true)
  }

  const handlePurchasePackage = (client: ClientProfile) => {
    setSelectedClient(client)
    setShowPurchaseFlow(true)
  }

  const handleCreateNewClient = async () => {
    try {
      setLoading(true)
      setError(null)

      const result = await createClientProfile(newClientData)

      if (result.success && result.client) {
        setClients([...clients, result.client])
        setNewClientData({
          first_name: "",
          last_name: "",
          email: "",
          phone: "",
          date_of_birth: "",
          preferred_location_id: "",
        })
        setShowNewClientForm(false)
        setSelectedClient(result.client)
      } else {
        setError(result.error || "Failed to create client")
      }
    } catch (err) {
      console.error("Error creating client:", err)
      setError("Failed to create client")
    } finally {
      setLoading(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatPhoneNumber = (phone: string) => {
    if (!phone) return ""
    const cleaned = phone.replace(/\D/g, "")
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
    }
    return phone
  }

  const totalClients = clients.length
  const activeClients = clients.filter((c) => c.is_active).length
  const totalVisits = clients.reduce((sum, c) => sum + c.total_visits, 0)
  const recentClients = clients.filter(
    (c) => c.last_visit && new Date(c.last_visit) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Clients</h1>
          <p className="text-muted-foreground">Manage your client database and packages</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={() => setShowNewClientForm(true)} size="sm">
            <UserPlus className="h-4 w-4 mr-2" />
            New Client
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Clients</p>
                <p className="text-2xl font-bold">{totalClients}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Clients</p>
                <p className="text-2xl font-bold">{activeClients}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Visits</p>
                <p className="text-2xl font-bold">{totalVisits}</p>
              </div>
              <Calendar className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Recent Visits</p>
                <p className="text-2xl font-bold">{recentClients.length}</p>
              </div>
              <History className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Client Search/Lookup */}
        <div className="lg:col-span-1">
          <StaffClientLookup onClientSelect={handleClientSelect} selectedClient={selectedClient} mode="both" />
        </div>

        {/* Client Details */}
        <div className="lg:col-span-2">
          {selectedClient ? (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="packages">Packages</TabsTrigger>
                <TabsTrigger value="treatments">Treatments</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Client Profile
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-2xl font-medium">{getInitials(selectedClient.full_name)}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-semibold">{selectedClient.full_name}</h3>
                          <Badge variant="outline">{selectedClient.membership_number}</Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span>{selectedClient.email}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span>{formatPhoneNumber(selectedClient.phone)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-muted-foreground" />
                            <span>{selectedClient.qr_code}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span>{selectedClient.total_visits} total visits</span>
                          </div>
                          {selectedClient.last_visit && (
                            <div className="flex items-center gap-2">
                              <History className="h-4 w-4 text-muted-foreground" />
                              <span>Last visit: {new Date(selectedClient.last_visit).toLocaleDateString()}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span>Member since: {new Date(selectedClient.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <Button onClick={() => handleViewPackages(selectedClient)} className="h-20 flex-col">
                        <Package className="h-6 w-6 mb-2" />
                        <span>View Packages</span>
                      </Button>
                      <Button onClick={() => handlePurchasePackage(selectedClient)} className="h-20 flex-col">
                        <CreditCard className="h-6 w-6 mb-2" />
                        <span>Sell Package</span>
                      </Button>
                      <Button variant="outline" className="h-20 flex-col bg-transparent">
                        <Calendar className="h-6 w-6 mb-2" />
                        <span>Book Treatment</span>
                      </Button>
                      <Button variant="outline" className="h-20 flex-col bg-transparent">
                        <History className="h-6 w-6 mb-2" />
                        <span>View History</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="packages" className="space-y-4">
                <ClientPackageDashboard clientId={selectedClient.id} />
              </TabsContent>

              <TabsContent value="treatments" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Treatment History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8">
                      <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Treatment history will be displayed here</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="activity" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Client Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8">
                      <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">Activity log will be displayed here</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Select a Client</h3>
                <p className="text-muted-foreground">
                  Search for a client or use direct lookup to view their profile and packages
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Client Packages Dialog */}
      <Dialog open={showClientPackages} onOpenChange={setShowClientPackages}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedClient?.full_name} - Packages</DialogTitle>
          </DialogHeader>
          {selectedClient && <ClientPackageDashboard clientId={selectedClient.id} />}
        </DialogContent>
      </Dialog>

      {/* Package Purchase Dialog */}
      <Dialog open={showPurchaseFlow} onOpenChange={setShowPurchaseFlow}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Sell Package - {selectedClient?.full_name}</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <PackagePurchaseFlow
              clientId={selectedClient.id}
              onComplete={() => setShowPurchaseFlow(false)}
              onCancel={() => setShowPurchaseFlow(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* New Client Form Dialog */}
      <Dialog open={showNewClientForm} onOpenChange={setShowNewClientForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">First Name</Label>
                <Input
                  id="first_name"
                  value={newClientData.first_name}
                  onChange={(e) => setNewClientData({ ...newClientData, first_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="last_name">Last Name</Label>
                <Input
                  id="last_name"
                  value={newClientData.last_name}
                  onChange={(e) => setNewClientData({ ...newClientData, last_name: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={newClientData.email}
                onChange={(e) => setNewClientData({ ...newClientData, email: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={newClientData.phone}
                onChange={(e) => setNewClientData({ ...newClientData, phone: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="date_of_birth">Date of Birth (Optional)</Label>
              <Input
                id="date_of_birth"
                type="date"
                value={newClientData.date_of_birth}
                onChange={(e) => setNewClientData({ ...newClientData, date_of_birth: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="preferred_location">Preferred Location (Optional)</Label>
              <Select
                value={newClientData.preferred_location_id}
                onValueChange={(value) => setNewClientData({ ...newClientData, preferred_location_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="loc1">Downtown Spa</SelectItem>
                  <SelectItem value="loc2">Uptown Wellness</SelectItem>
                  <SelectItem value="loc3">West Side Clinic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowNewClientForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={handleCreateNewClient}
                disabled={
                  loading ||
                  !newClientData.first_name ||
                  !newClientData.last_name ||
                  !newClientData.email ||
                  !newClientData.phone
                }
                className="flex-1"
              >
                {loading ? "Creating..." : "Create Client"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
