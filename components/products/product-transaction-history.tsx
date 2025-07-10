"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Search, Download, CalendarIcon, Filter, TrendingUp, TrendingDown } from "lucide-react"
import { format } from "date-fns"

interface ProductTransaction {
  id: string
  product_id: string
  product_name: string
  product_sku: string
  location_id: string
  location_name: string
  transaction_type: "sale" | "restock" | "adjustment" | "return" | "transfer"
  quantity_change: number
  previous_stock: number
  new_stock: number
  unit_price: number
  total_value: number
  notes: string
  created_by: string
  created_at: string
}

interface ProductTransactionHistoryProps {
  productId?: string
  locationId?: string
}

export function ProductTransactionHistory({ productId, locationId }: ProductTransactionHistoryProps) {
  const [transactions, setTransactions] = useState<ProductTransaction[]>([])
  const [filteredTransactions, setFilteredTransactions] = useState<ProductTransaction[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState(locationId || "all")
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({})
  const [isLoading, setIsLoading] = useState(true)

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockTransactions: ProductTransaction[] = [
      {
        id: "txn-1",
        product_id: "prod-1",
        product_name: "Vitamin C Serum",
        product_sku: "VCS-001",
        location_id: "loc-1",
        location_name: "Downtown Spa",
        transaction_type: "sale",
        quantity_change: -2,
        previous_stock: 27,
        new_stock: 25,
        unit_price: 45.0,
        total_value: 90.0,
        notes: "Sold to client #1234",
        created_by: "Sarah Johnson",
        created_at: "2024-01-15T14:30:00Z",
      },
      {
        id: "txn-2",
        product_id: "prod-1",
        product_name: "Vitamin C Serum",
        product_sku: "VCS-001",
        location_id: "loc-1",
        location_name: "Downtown Spa",
        transaction_type: "restock",
        quantity_change: 20,
        previous_stock: 7,
        new_stock: 27,
        unit_price: 30.0,
        total_value: 600.0,
        notes: "Weekly inventory restock",
        created_by: "Mike Chen",
        created_at: "2024-01-14T09:15:00Z",
      },
      {
        id: "txn-3",
        product_id: "prod-2",
        product_name: "Daily Moisturizer",
        product_sku: "DM-002",
        location_id: "loc-2",
        location_name: "Uptown Spa",
        transaction_type: "adjustment",
        quantity_change: -1,
        previous_stock: 4,
        new_stock: 3,
        unit_price: 32.0,
        total_value: -32.0,
        notes: "Damaged product removed",
        created_by: "Lisa Wong",
        created_at: "2024-01-13T16:45:00Z",
      },
      {
        id: "txn-4",
        product_id: "prod-1",
        product_name: "Vitamin C Serum",
        product_sku: "VCS-001",
        location_id: "loc-2",
        location_name: "Uptown Spa",
        transaction_type: "transfer",
        quantity_change: 5,
        previous_stock: 12,
        new_stock: 17,
        unit_price: 30.0,
        total_value: 150.0,
        notes: "Transfer from Downtown Spa",
        created_by: "Admin System",
        created_at: "2024-01-12T11:20:00Z",
      },
    ]

    // Filter by productId if provided
    const filtered = productId ? mockTransactions.filter((txn) => txn.product_id === productId) : mockTransactions

    setTransactions(filtered)
    setIsLoading(false)
  }, [productId])

  // Filter transactions
  useEffect(() => {
    let filtered = transactions

    if (searchTerm) {
      filtered = filtered.filter(
        (txn) =>
          txn.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          txn.product_sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
          txn.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
          txn.created_by.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((txn) => txn.transaction_type === typeFilter)
    }

    if (locationFilter !== "all") {
      filtered = filtered.filter((txn) => txn.location_id === locationFilter)
    }

    if (dateRange.from) {
      filtered = filtered.filter((txn) => new Date(txn.created_at) >= dateRange.from!)
    }

    if (dateRange.to) {
      filtered = filtered.filter((txn) => new Date(txn.created_at) <= dateRange.to!)
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    setFilteredTransactions(filtered)
  }, [transactions, searchTerm, typeFilter, locationFilter, dateRange])

  const getTransactionIcon = (type: string, quantityChange: number) => {
    if (quantityChange > 0) {
      return <TrendingUp className="h-4 w-4 text-green-500" />
    } else {
      return <TrendingDown className="h-4 w-4 text-red-500" />
    }
  }

  const getTransactionBadge = (type: string) => {
    const badges = {
      sale: <Badge variant="default">Sale</Badge>,
      restock: (
        <Badge variant="secondary" className="bg-green-100 text-green-800">
          Restock
        </Badge>
      ),
      adjustment: (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
          Adjustment
        </Badge>
      ),
      return: (
        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
          Return
        </Badge>
      ),
      transfer: <Badge variant="outline">Transfer</Badge>,
    }
    return badges[type as keyof typeof badges] || <Badge variant="outline">{type}</Badge>
  }

  const exportToCSV = () => {
    const headers = [
      "Date",
      "Product",
      "SKU",
      "Location",
      "Type",
      "Quantity Change",
      "Previous Stock",
      "New Stock",
      "Unit Price",
      "Total Value",
      "Notes",
      "Created By",
    ]

    const csvData = filteredTransactions.map((txn) => [
      format(new Date(txn.created_at), "yyyy-MM-dd HH:mm:ss"),
      txn.product_name,
      txn.product_sku,
      txn.location_name,
      txn.transaction_type,
      txn.quantity_change,
      txn.previous_stock,
      txn.new_stock,
      txn.unit_price,
      txn.total_value,
      txn.notes,
      txn.created_by,
    ])

    const csvContent = [headers, ...csvData].map((row) => row.join(",")).join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `product-transactions-${format(new Date(), "yyyy-MM-dd")}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const totalTransactions = filteredTransactions.length
  const totalValue = filteredTransactions.reduce((sum, txn) => sum + txn.total_value, 0)
  const stockIncrease = filteredTransactions
    .filter((txn) => txn.quantity_change > 0)
    .reduce((sum, txn) => sum + txn.quantity_change, 0)
  const stockDecrease = filteredTransactions
    .filter((txn) => txn.quantity_change < 0)
    .reduce((sum, txn) => sum + Math.abs(txn.quantity_change), 0)

  if (isLoading) {
    return <div>Loading transaction history...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Transaction History</h2>
          <p className="text-muted-foreground">Complete audit trail of all product transactions</p>
        </div>
        <Button onClick={exportToCSV} variant="outline" disabled={filteredTransactions.length === 0}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <div className="h-4 w-4 bg-blue-500 rounded-full" />
              <div>
                <p className="text-sm font-medium">Total Transactions</p>
                <p className="text-2xl font-bold">{totalTransactions}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Stock Added</p>
                <p className="text-2xl font-bold text-green-600">{stockIncrease}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingDown className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Stock Removed</p>
                <p className="text-2xl font-bold text-red-600">{stockDecrease}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <div className="h-4 w-4 bg-purple-500 rounded-full" />
              <div>
                <p className="text-sm font-medium">Total Value</p>
                <p className={`text-2xl font-bold ${totalValue >= 0 ? "text-green-600" : "text-red-600"}`}>
                  ${Math.abs(totalValue).toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History ({filteredTransactions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="sale">Sales</SelectItem>
                <SelectItem value="restock">Restocks</SelectItem>
                <SelectItem value="adjustment">Adjustments</SelectItem>
                <SelectItem value="return">Returns</SelectItem>
                <SelectItem value="transfer">Transfers</SelectItem>
              </SelectContent>
            </Select>

            {!locationId && (
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  <SelectItem value="loc-1">Downtown Spa</SelectItem>
                  <SelectItem value="loc-2">Uptown Spa</SelectItem>
                  <SelectItem value="loc-3">Mall Spa</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[200px] bg-transparent">
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    "Pick a date range"
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Transactions Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Product</TableHead>
                  {!locationId && <TableHead>Location</TableHead>}
                  <TableHead>Type</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Stock Change</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      <div className="text-sm">
                        <div className="font-medium">{format(new Date(transaction.created_at), "MMM dd, yyyy")}</div>
                        <div className="text-muted-foreground">
                          {format(new Date(transaction.created_at), "HH:mm:ss")}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{transaction.product_name}</div>
                        <div className="text-sm text-muted-foreground">{transaction.product_sku}</div>
                      </div>
                    </TableCell>
                    {!locationId && <TableCell>{transaction.location_name}</TableCell>}
                    <TableCell>{getTransactionBadge(transaction.transaction_type)}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getTransactionIcon(transaction.transaction_type, transaction.quantity_change)}
                        <span
                          className={`font-medium ${
                            transaction.quantity_change > 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {transaction.quantity_change > 0 ? "+" : ""}
                          {transaction.quantity_change}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div>
                          {transaction.previous_stock} → {transaction.new_stock}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`font-medium ${transaction.total_value >= 0 ? "text-green-600" : "text-red-600"}`}
                      >
                        ${Math.abs(transaction.total_value).toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{transaction.created_by}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {transaction.notes}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredTransactions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">No transactions found matching your criteria.</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
