"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, MoreHorizontal, Edit, Trash2, Link, Clock, DollarSign } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration_minutes: number
  requires_consent: boolean
  is_active: boolean
  treatment_count: number
}

interface Treatment {
  id: string
  name: string
  category_name?: string
}

interface TreatmentAddonManagerProps {
  addons: TreatmentAddon[]
  treatments: Treatment[]
  onAddonsChange: () => void
}

export function TreatmentAddonManager({ addons, treatments, onAddonsChange }: TreatmentAddonManagerProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [deletingAddon, setDeletingAddon] = useState<TreatmentAddon | null>(null)
  const { toast } = useToast()

  const handleDeleteAddon = async (addon: TreatmentAddon) => {
    try {
      const response = await fetch(`/api/treatment-addons/${addon.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete addon")
      }

      onAddonsChange()
      setDeletingAddon(null)
      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete add-on",
        variant: "destructive",
      })
    }
  }

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && addon.is_active) ||
      (statusFilter === "inactive" && !addon.is_active)

    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Treatment Add-ons</h2>
          <p className="text-muted-foreground">Manage additional services and enhancements</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Add-on
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search add-ons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Add-ons Table */}
      <Card>
        <CardHeader>
          <CardTitle>Add-ons ({filteredAddons.length})</CardTitle>
          <CardDescription>Manage treatment add-ons and their associations</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Treatments</TableHead>
                <TableHead>Consent</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAddons.map((addon) => (
                <TableRow key={addon.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{addon.name}</div>
                      <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {addon.price}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {addon.duration_minutes}m
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Link className="h-3 w-3" />
                      {addon.treatment_count}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={addon.requires_consent ? "destructive" : "secondary"}>
                      {addon.requires_consent ? "Required" : "None"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={addon.is_active ? "default" : "secondary"}>
                      {addon.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Link className="h-4 w-4 mr-2" />
                          Manage Associations
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeletingAddon(addon)} className="text-destructive">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredAddons.length === 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No add-ons found matching your criteria</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingAddon} onOpenChange={() => setDeletingAddon(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Add-on</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingAddon?.name}"? This will remove it from all associated
              treatments. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingAddon && handleDeleteAddon(deletingAddon)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
