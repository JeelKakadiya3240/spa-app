"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Search,
  Plus,
  Users,
  Package,
  Phone,
  Mail,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  CreditCard,
  Activity,
  Filter,
  MoreHorizontal,
  Edit,
  UserCheck,
  UserX,
} from "lucide-react"
import { getAllClients, getClientById, deactivateClient, reactivateClient, type ClientProfile } from "@/lib/client-auth"
import { getPackageSessions, type PackageSession } from "@/lib/comprehensive-packages"
import { DashboardLayout } from "@/components/dashboard-layout"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PackagePurchaseFlow } from "@/components/package-purchase-flow"

interface ClientDetails {
  profile: ClientProfile
  sessions: PackageSession[]
  stats: {
    totalPackages: number
    activePackages: number
    totalSpent: number
    lastVisit: string | null
  }
}

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientProfile[]>([])
  const [filteredClients, setFilteredClients] = useState<ClientProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedClient, setSelectedClient] = useState<ClientDetails | null>(null)
  const [clientDetailsOpen, setClientDetailsOpen] = useState(false)
  const [purchaseFlowOpen, setPurchaseFlowOpen] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [error, setError] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")

  useEffect(() => {
    loadClients()
  }, [])

  useEffect(() => {
    let filtered = clients
    if (filterStatus !== "all") {
      filtered = filtered.filter((client) => (filterStatus === "active" ? client.is_active : !client.is_active))
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (client) =>
          client.full_name?.toLowerCase().includes(term) ||
          client.email?.toLowerCase().includes(term) ||
          client.phone?.toLowerCase().includes(term) ||
          client.membership_number?.toLowerCase().includes(term),
      )
    }
    setFilteredClients(filtered)
  }, [clients, searchTerm, filterStatus])

  const loadClients = async () => {
    try {
      setLoading(true)
      setError("")
      const clientsData = await getAllClients()
      setClients(clientsData)
    } catch (error) {
      console.error("Error loading clients:", error)
      setError("Failed to load clients. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (term: string) => {
    setSearchTerm(term)
  }

  const fetchClientDetails = async (clientId: string): Promise<ClientDetails> => {
    const client = await getClientById(clientId)
    if (!client) throw new Error("Client not found")

    const sessions = await getPackageSessions(undefined, clientId)

    const totalPackages = new Set(sessions.map((s) => s.package_id)).size
    const activePackages = new Set(sessions.filter((s) => s.status === "active").map((s) => s.package_id)).size
    const totalSpent = sessions.reduce((sum, s) => sum + (s.total_paid || 0), 0)
    const lastVisit = client.last_visit || null

    return {
      profile: client,
      sessions,
      stats: {
        totalPackages,
        activePackages,
        totalSpent,
        lastVisit,
      },
    }
  }

  const handleClientSelect = async (client: ClientProfile) => {
    try {
      setLoadingDetails(true)
      setClientDetailsOpen(true)
      const details = await fetchClientDetails(client.id!)
      setSelectedClient(details)
    } catch (error) {
      console.error("Error fetching client details:", error)
      setError("Failed to load client details. Please try again.")
      setClientDetailsOpen(false)
    } finally {
      setLoadingDetails(false)
    }
  }

  const handleDeactivateClient = async (clientId: string) => {
    try {
      await deactivateClient(clientId)
      await loadClients()
      setClientDetailsOpen(false)
      setSelectedClient(null)
    } catch (error) {
      console.error("Error deactivating client:", error)
      setError("Failed to deactivate client. Please try again.")
    }
  }

  const handleReactivateClient = async (clientId: string) => {
    try {
      await reactivateClient(clientId)
      await loadClients()
      setClientDetailsOpen(false)
      setSelectedClient(null)
    } catch (error) {
      console.error("Error reactivating client:", error)
      setError("Failed to reactivate client. Please try again.")
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
  }

  const totalClients = clients.length
  const activeClients = clients.filter((client) => client.is_active).length
  const inactiveClients = totalClients - activeClients
  const newClientsThisMonth = clients.filter((client) => {
    if (!client.created_at) return false
    const createdDate = new Date(client.created_at)
    const now = new Date()
    return createdDate.getMonth() === now.getMonth() && createdDate.getFullYear() === now.getFullYear()
  }).length

  return (
    <DashboardLayout>
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Clients</h2>
            <p className="text-muted-foreground">Manage your client database and view client details</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Client
            </Button>
          </div>
        </div>

        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalClients}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Clients</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeClients}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive Clients</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inactiveClients}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">New This Month</CardTitle>
              <Activity className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{newClientsThisMonth}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Client Directory</CardTitle>
            <CardDescription>Search and filter your client database</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search clients..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Button
                  variant={filterStatus === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("all")}
                >
                  All
                </Button>
                <Button
                  variant={filterStatus === "active" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("active")}
                >
                  Active
                </Button>
                <Button
                  variant={filterStatus === "inactive" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("inactive")}
                >
                  Inactive
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Clients ({filteredClients.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredClients.map((client) => (
                  <Card
                    key={client.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleClientSelect(client)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{client.full_name}</CardTitle>
                            <CardDescription className="text-sm">{client.membership_number}</CardDescription>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                              <Edit className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                setPurchaseFlowOpen(true)
                                setSelectedClient({ profile: client, sessions: [], stats: {} } as any)
                              }}
                            >
                              <Package className="mr-2 h-4 w-4" /> Sell Package
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {client.is_active ? (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeactivateClient(client.id!)
                                }}
                                className="text-red-600"
                              >
                                <UserX className="mr-2 h-4 w-4" /> Deactivate
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleReactivateClient(client.id!)
                                }}
                                className="text-green-600"
                              >
                                <UserCheck className="mr-2 h-4 w-4" /> Reactivate
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Mail className="mr-2 h-3 w-3" /> {client.email}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Phone className="mr-2 h-3 w-3" /> {client.phone}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={clientDetailsOpen} onOpenChange={setClientDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>{selectedClient?.profile.full_name}</span>
                <Badge variant={selectedClient?.profile.is_active ? "default" : "secondary"}>
                  {selectedClient?.profile.is_active ? "Active" : "Inactive"}
                </Badge>
              </DialogTitle>
              <DialogDescription>
                Member since {selectedClient?.profile.created_at && formatDate(selectedClient.profile.created_at)}
              </DialogDescription>
            </DialogHeader>
            {loadingDetails ? (
              <div className="text-center py-8">Loading details...</div>
            ) : (
              selectedClient && (
                <ScrollArea className="max-h-[70vh] pr-6">
                  <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Contact Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <p>
                            <Mail className="h-4 w-4 inline mr-2" />
                            {selectedClient.profile.email}
                          </p>
                          <p>
                            <Phone className="h-4 w-4 inline mr-2" />
                            {selectedClient.profile.phone}
                          </p>
                          <p>
                            <CreditCard className="h-4 w-4 inline mr-2" />
                            {selectedClient.profile.membership_number}
                          </p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Client Statistics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Total Packages:</span> <strong>{selectedClient.stats.totalPackages}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Active Packages:</span> <strong>{selectedClient.stats.activePackages}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Total Spent:</span> <strong>{formatCurrency(selectedClient.stats.totalSpent)}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Last Visit:</span>{" "}
                            <strong>
                              {selectedClient.stats.lastVisit ? formatDate(selectedClient.stats.lastVisit) : "N/A"}
                            </strong>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                    <Tabs defaultValue="packages">
                      <TabsList>
                        <TabsTrigger value="packages">Packages ({selectedClient.sessions.length})</TabsTrigger>
                      </TabsList>
                      <TabsContent value="packages" className="space-y-3">
                        {selectedClient.sessions.map((session) => (
                          <Card key={session.id}>
                            <CardContent className="pt-4">
                              <div className="flex justify-between">
                                <div>
                                  <h4 className="font-medium">{session.package?.name}</h4>
                                  <p className="text-sm text-muted-foreground">
                                    Purchased {formatDate(session.purchased_at)}
                                  </p>
                                </div>
                                <Badge variant={session.status === "active" ? "default" : "secondary"}>
                                  {session.status}
                                </Badge>
                              </div>
                              <Separator className="my-2" />
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                  <p className="text-muted-foreground">Remaining</p>
                                  <p className="font-medium">{session.sessions_remaining}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">Total</p>
                                  <p className="font-medium">{session.total_sessions}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">Expires</p>
                                  <p className="font-medium">{formatDate(session.expires_at)}</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </TabsContent>
                    </Tabs>
                  </div>
                </ScrollArea>
              )
            )}
          </DialogContent>
        </Dialog>

        {selectedClient && (
          <PackagePurchaseFlow
            isOpen={purchaseFlowOpen}
            onClose={() => setPurchaseFlowOpen(false)}
            clientId={selectedClient.profile.id}
            locationId={selectedClient.profile.preferred_location_id || ""}
            onPurchaseComplete={() => {
              setPurchaseFlowOpen(false)
              handleClientSelect(selectedClient.profile) // Refresh details
            }}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
