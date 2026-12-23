"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Toaster } from "@/components/ui/toaster"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Plus,
  Search,
  Bell,
  Edit,
  Trash2,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react"

// Types
interface Product {
  id: number
  name: string
  sku: string
  category: string
  quantity: number
  minStock: number
  maxStock: number
  price: number
  supplier: string
  description?: string
  lastUpdated: Date
  status: "active" | "inactive"
}

interface AlertType {
  id: number
  type: "low-stock" | "out-of-stock" | "overstocked"
  message: string
  severity: "critical" | "warning" | "info"
  productId: number
  timestamp: Date
}

interface SalesData {
  month: string
  sales: number
  orders: number
}

// Mock data with proper typing
const initialInventory: Product[] = [
  {
    id: 1,
    name: "Laptop Dell XPS 13",
    sku: "DELL-XPS-001",
    category: "Electronics",
    quantity: 25,
    minStock: 10,
    maxStock: 100,
    price: 999.99,
    supplier: "Dell Inc",
    description: "High-performance ultrabook with Intel Core i7",
    lastUpdated: new Date(),
    status: "active",
  },
  {
    id: 2,
    name: "iPhone 15 Pro",
    sku: "APPL-IP15-001",
    category: "Electronics",
    quantity: 8,
    minStock: 15,
    maxStock: 50,
    price: 1199.99,
    supplier: "Apple Inc",
    description: "Latest iPhone with advanced camera system",
    lastUpdated: new Date(),
    status: "active",
  },
  {
    id: 3,
    name: "Office Chair Ergonomic",
    sku: "FURN-CHR-001",
    category: "Furniture",
    quantity: 45,
    minStock: 20,
    maxStock: 80,
    price: 299.99,
    supplier: "Office Depot",
    description: "Comfortable ergonomic office chair with lumbar support",
    lastUpdated: new Date(),
    status: "active",
  },
  {
    id: 4,
    name: "Wireless Mouse Logitech",
    sku: "LOGI-MSE-001",
    category: "Electronics",
    quantity: 3,
    minStock: 25,
    maxStock: 100,
    price: 49.99,
    supplier: "Logitech",
    description: "Precision wireless mouse with long battery life",
    lastUpdated: new Date(),
    status: "active",
  },
  {
    id: 5,
    name: "Standing Desk",
    sku: "FURN-DSK-001",
    category: "Furniture",
    quantity: 12,
    minStock: 8,
    maxStock: 30,
    price: 599.99,
    supplier: "IKEA",
    description: "Height-adjustable standing desk",
    lastUpdated: new Date(),
    status: "active",
  },
]

const salesData: SalesData[] = [
  { month: "Jan", sales: 4000, orders: 240 },
  { month: "Feb", sales: 3000, orders: 198 },
  { month: "Mar", sales: 5000, orders: 300 },
  { month: "Apr", sales: 4500, orders: 278 },
  { month: "May", sales: 6000, orders: 350 },
  { month: "Jun", sales: 5500, orders: 325 },
]

const categoryData = [
  { name: "Electronics", value: 65, color: "#0088FE" },
  { name: "Furniture", value: 25, color: "#00C49F" },
  { name: "Office Supplies", value: 10, color: "#FFBB28" },
]

const categories = ["Electronics", "Furniture", "Office Supplies", "Accessories", "Software"]

export default function StockManagementApp() {
  const [inventory, setInventory] = useState<Product[]>(initialInventory)
  const [alerts, setAlerts] = useState<AlertType[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [activeTab, setActiveTab] = useState("inventory")
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(true)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const { toast } = useToast()

  const [newProduct, setNewProduct] = useState<Omit<Product, "id" | "lastUpdated">>({
    name: "",
    sku: "",
    category: "",
    quantity: 0,
    minStock: 0,
    maxStock: 0,
    price: 0,
    supplier: "",
    description: "",
    status: "active",
  })

  // Generate unique SKU
  const generateSKU = useCallback((name: string, category: string): string => {
    const namePrefix = name
      .substring(0, 4)
      .toUpperCase()
      .replace(/[^A-Z]/g, "X")
    const categoryPrefix = category
      .substring(0, 3)
      .toUpperCase()
      .replace(/[^A-Z]/g, "X")
    const existingSKUs = new Set(inventory.map((item) => item.sku.toLowerCase()))
    let number = 1
    let sku = ""
    do {
      sku = `${categoryPrefix}-${namePrefix}-${String(number).padStart(3, "0")}`
      number++
    } while (existingSKUs.has(sku.toLowerCase()))
    return sku
  }, [inventory])

  // Validate product data
  const validateProduct = useCallback(
    (product: Omit<Product, "id" | "lastUpdated">): string[] => {
      const errors: string[] = []

      if (!product.name.trim()) errors.push("Product name is required")
      if (!product.sku.trim()) errors.push("SKU is required")
      if (!product.category) errors.push("Category is required")
      if (product.quantity < 0) errors.push("Quantity cannot be negative")
      if (product.minStock < 0) errors.push("Minimum stock cannot be negative")
      if (product.maxStock <= 0) errors.push("Maximum stock must be greater than 0")
      if (product.minStock >= product.maxStock) errors.push("Minimum stock must be less than maximum stock")
      if (product.price < 0) errors.push("Price cannot be negative")
      if (!product.supplier.trim()) errors.push("Supplier is required")

      // Check for duplicate SKU
      const existingSKU = inventory.find(
        (item) =>
          item.sku.toLowerCase() === product.sku.toLowerCase() && (!editingProduct || item.id !== editingProduct.id),
      )
      if (existingSKU) errors.push("SKU already exists")

      return errors
    },
    [inventory, editingProduct],
  )

  // Real-time inventory updates simulation
  useEffect(() => {
    if (!isRealTimeEnabled) return

    const interval = setInterval(() => {
      setInventory((prev) =>
        prev.map((item) => {
          // Randomly update quantities to simulate real-time changes
          if (Math.random() > 0.85) {
            const change = Math.floor(Math.random() * 6) - 3 // -3 to +2
            const newQuantity = Math.max(0, Math.min(item.maxStock, item.quantity + change))

            if (newQuantity !== item.quantity) {
              toast({
                title: "Stock Updated",
                description: `${item.name}: ${item.quantity} → ${newQuantity}`,
                duration: 2000,
              })

              return {
                ...item,
                quantity: newQuantity,
                lastUpdated: new Date(),
              }
            }
          }
          return item
        }),
      )
    }, 8000) // Update every 8 seconds

    return () => clearInterval(interval)
  }, [isRealTimeEnabled, toast])

  // Generate alerts based on inventory levels
  useEffect(() => {
    const newAlerts: AlertType[] = []

    inventory.forEach((item) => {
      if (item.status === "inactive") return

      if (item.quantity === 0) {
        newAlerts.push({
          id: Date.now() + item.id,
          type: "out-of-stock",
          message: `${item.name} is out of stock`,
          severity: "critical",
          productId: item.id,
          timestamp: new Date(),
        })
      } else if (item.quantity <= item.minStock) {
        newAlerts.push({
          id: Date.now() + item.id + 1000,
          type: "low-stock",
          message: `${item.name} is running low (${item.quantity} remaining, minimum: ${item.minStock})`,
          severity: "warning",
          productId: item.id,
          timestamp: new Date(),
        })
      } else if (item.quantity >= item.maxStock * 0.9) {
        newAlerts.push({
          id: Date.now() + item.id + 2000,
          type: "overstocked",
          message: `${item.name} is overstocked (${item.quantity} units, maximum: ${item.maxStock})`,
          severity: "info",
          productId: item.id,
          timestamp: new Date(),
        })
      }
    })

    setAlerts(newAlerts)
  }, [inventory])

  // Filter inventory based on search and category
  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.supplier.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Calculate metrics
  const totalValue = inventory.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const totalItems = inventory.reduce((sum, item) => sum + item.quantity, 0)
  const lowStockCount = inventory.filter((item) => item.quantity <= item.minStock && item.status === "active").length
  const outOfStockCount = inventory.filter((item) => item.quantity === 0 && item.status === "active").length
  const activeProducts = inventory.filter((item) => item.status === "active").length

  // Add new product
  const addProduct = useCallback(() => {
    // An empty SKU is generated before validation, as the form promises
    const productData = {
      ...newProduct,
      sku: newProduct.sku.trim() || generateSKU(newProduct.name, newProduct.category),
    }
    const errors = validateProduct(productData)

    if (errors.length > 0) {
      toast({
        title: "Validation Error",
        description: errors.join(", "),
        variant: "destructive",
      })
      return
    }

    const product: Product = {
      ...productData,
      id: Date.now(),
      lastUpdated: new Date(),
    }

    setInventory((prev) => [...prev, product])
    setNewProduct({
      name: "",
      sku: "",
      category: "",
      quantity: 0,
      minStock: 0,
      maxStock: 0,
      price: 0,
      supplier: "",
      description: "",
      status: "active",
    })
    setIsAddDialogOpen(false)

    toast({
      title: "Product Added",
      description: `${product.name} has been added to inventory`,
    })
  }, [newProduct, validateProduct, generateSKU, toast])

  // Update product quantity
  const updateQuantity = useCallback(
    (id: number, newQuantity: number) => {
      if (newQuantity < 0) {
        toast({
          title: "Invalid Quantity",
          description: "Quantity cannot be negative",
          variant: "destructive",
        })
        return
      }

      setInventory((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity: newQuantity, lastUpdated: new Date() } : item)),
      )

      toast({
        title: "Quantity Updated",
        description: `Stock level updated successfully`,
      })
    },
    [toast],
  )

  // Edit product
  const editProduct = useCallback(() => {
    if (!editingProduct) return

    const errors = validateProduct(editingProduct)

    if (errors.length > 0) {
      toast({
        title: "Validation Error",
        description: errors.join(", "),
        variant: "destructive",
      })
      return
    }

    setInventory((prev) =>
      prev.map((item) => (item.id === editingProduct.id ? { ...editingProduct, lastUpdated: new Date() } : item)),
    )

    setEditingProduct(null)
    setIsEditDialogOpen(false)

    toast({
      title: "Product Updated",
      description: `${editingProduct.name} has been updated`,
    })
  }, [editingProduct, validateProduct, toast])

  // Delete product
  const deleteProduct = useCallback(
    (product: Product) => {
      setInventory((prev) => prev.filter((item) => item.id !== product.id))
      setIsDeleteDialogOpen(false)
      setProductToDelete(null)

      toast({
        title: "Product Deleted",
        description: `${product.name} has been removed from inventory`,
      })
    },
    [toast],
  )

  // Toggle product status
  const toggleProductStatus = useCallback(
    (id: number) => {
      setInventory((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: item.status === "active" ? "inactive" : "active",
                lastUpdated: new Date(),
              }
            : item,
        ),
      )

      toast({
        title: "Status Updated",
        description: "Product status has been changed",
      })
    },
    [toast],
  )

  // Export functionality
  const exportData = useCallback(
    (type: "inventory" | "alerts" | "reports") => {
      let data: any[] = []
      let filename = ""

      switch (type) {
        case "inventory":
          data = inventory.map((item) => ({
            Name: item.name,
            SKU: item.sku,
            Category: item.category,
            Quantity: item.quantity,
            "Min Stock": item.minStock,
            "Max Stock": item.maxStock,
            Price: item.price,
            Supplier: item.supplier,
            Status: item.status,
            "Last Updated": item.lastUpdated.toLocaleDateString(),
          }))
          filename = "inventory-export.json"
          break
        case "alerts":
          data = alerts.map((alert) => ({
            Type: alert.type,
            Message: alert.message,
            Severity: alert.severity,
            Timestamp: alert.timestamp.toLocaleDateString(),
          }))
          filename = "alerts-export.json"
          break
        case "reports":
          data = {
            summary: {
              totalProducts: inventory.length,
              activeProducts,
              totalValue,
              totalItems,
              lowStockCount,
              outOfStockCount,
            },
            inventory,
            alerts,
            generatedAt: new Date().toISOString(),
          }
          filename = "full-report.json"
          break
      }

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "Export Complete",
        description: `${filename} has been downloaded`,
      })
    },
    [inventory, alerts, activeProducts, totalValue, totalItems, lowStockCount, outOfStockCount, toast],
  )

  // Get stock status
  const getStockStatus = (item: Product) => {
    if (item.status === "inactive") return { status: "Inactive", variant: "secondary" as const }
    if (item.quantity === 0) return { status: "Out of Stock", variant: "destructive" as const }
    if (item.quantity <= item.minStock) return { status: "Low Stock", variant: "secondary" as const }
    if (item.quantity >= item.maxStock * 0.9) return { status: "Overstocked", variant: "outline" as const }
    return { status: "In Stock", variant: "default" as const }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Stock Management System</h1>
            <p className="text-gray-600">Real-time inventory tracking and analytics</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsRealTimeEnabled(!isRealTimeEnabled)}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isRealTimeEnabled ? "animate-spin" : ""}`} />
              Real-time: {isRealTimeEnabled ? "ON" : "OFF"}
            </Button>
            <Button variant="outline" size="sm">
              <Bell className="h-4 w-4 mr-2" />
              Alerts ({alerts.length})
            </Button>
            <Button size="sm" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-2">
            {alerts.slice(0, 3).map((alert) => (
              <Alert key={alert.id} variant={alert.severity === "critical" ? "destructive" : "default"}>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>
                  {alert.type === "out-of-stock"
                    ? "Critical Stock Alert"
                    : alert.type === "low-stock"
                      ? "Low Stock Warning"
                      : "Overstock Notice"}
                </AlertTitle>
                <AlertDescription>{alert.message}</AlertDescription>
              </Alert>
            ))}
            {alerts.length > 3 && <p className="text-sm text-gray-500 text-center">+{alerts.length - 3} more alerts</p>}
          </div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalValue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                <TrendingUp className="inline h-3 w-3 mr-1" />
                {activeProducts} active products
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalItems.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Across {inventory.length} products</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{lowStockCount}</div>
              <p className="text-xs text-muted-foreground">Require immediate attention</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{outOfStockCount}</div>
              <p className="text-xs text-muted-foreground">Critical stock level</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="space-y-4">
            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products, SKU, or supplier..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => exportData("inventory")}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>

            {/* Inventory Table */}
            <Card>
              <CardHeader>
                <CardTitle>Current Inventory ({filteredInventory.length} items)</CardTitle>
                <CardDescription>Real-time stock levels and product information</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Product</th>
                        <th className="text-left p-2">SKU</th>
                        <th className="text-left p-2">Category</th>
                        <th className="text-left p-2">Stock Level</th>
                        <th className="text-left p-2">Price</th>
                        <th className="text-left p-2">Status</th>
                        <th className="text-left p-2">Last Updated</th>
                        <th className="text-left p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInventory.map((item) => {
                        const stockStatus = getStockStatus(item)
                        return (
                          <tr key={item.id} className="border-b hover:bg-gray-50">
                            <td className="p-2">
                              <div>
                                <div className="font-medium">{item.name}</div>
                                <div className="text-sm text-gray-500">{item.supplier}</div>
                              </div>
                            </td>
                            <td className="p-2 font-mono text-sm">{item.sku}</td>
                            <td className="p-2">
                              <Badge variant="outline">{item.category}</Badge>
                            </td>
                            <td className="p-2">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <Input
                                    type="number"
                                    value={item.quantity}
                                    onChange={(e) => updateQuantity(item.id, Number.parseInt(e.target.value) || 0)}
                                    className="w-20 h-8"
                                    min="0"
                                    max={item.maxStock}
                                  />
                                  <span className="text-sm text-gray-500">/ {item.maxStock}</span>
                                </div>
                                <Progress
                                  value={Math.min((item.quantity / item.maxStock) * 100, 100)}
                                  className="h-2"
                                />
                                <div className="text-xs text-gray-500">Min: {item.minStock}</div>
                              </div>
                            </td>
                            <td className="p-2">${item.price.toFixed(2)}</td>
                            <td className="p-2">
                              <Badge variant={stockStatus.variant}>{stockStatus.status}</Badge>
                            </td>
                            <td className="p-2">
                              <div className="text-sm">
                                <div>{item.lastUpdated.toLocaleDateString()}</div>
                                <div className="text-gray-500">{item.lastUpdated.toLocaleTimeString()}</div>
                              </div>
                            </td>
                            <td className="p-2">
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => toggleProductStatus(item.id)}
                                  title={`${item.status === "active" ? "Deactivate" : "Activate"} product`}
                                >
                                  {item.status === "active" ? (
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-gray-500" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingProduct(item)
                                    setIsEditDialogOpen(true)
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setProductToDelete(item)
                                    setIsDeleteDialogOpen(true)
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {filteredInventory.length === 0 && (
                    <div className="text-center py-8 text-gray-500">No products found matching your criteria</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Sales Trend */}
              <Card>
                <CardHeader>
                  <CardTitle>Sales Trend</CardTitle>
                  <CardDescription>Monthly sales and order volume</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={salesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="sales" stroke="#8884d8" strokeWidth={2} name="Sales ($)" />
                      <Line type="monotone" dataKey="orders" stroke="#82ca9d" strokeWidth={2} name="Orders" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Category Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Inventory by Category</CardTitle>
                  <CardDescription>Distribution of products by category</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Stock Levels */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Stock Levels by Product</CardTitle>
                  <CardDescription>Current inventory levels vs minimum stock requirements</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={inventory.slice(0, 10)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} interval={0} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="quantity" fill="#8884d8" name="Current Stock" />
                      <Bar dataKey="minStock" fill="#ff7300" name="Minimum Stock" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold">Stock Alerts ({alerts.length})</h3>
                <p className="text-sm text-gray-600">Monitor critical inventory levels</p>
              </div>
              <Button variant="outline" onClick={() => exportData("alerts")}>
                <Download className="h-4 w-4 mr-2" />
                Export Alerts
              </Button>
            </div>

            <div className="grid gap-4">
              {alerts.map((alert) => (
                <Card key={alert.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          {alert.severity === "critical" && <XCircle className="h-5 w-5 text-red-500" />}
                          {alert.severity === "warning" && <AlertTriangle className="h-5 w-5 text-yellow-500" />}
                          {alert.severity === "info" && <Clock className="h-5 w-5 text-blue-500" />}
                        </div>
                        <div>
                          <div className="font-medium">
                            {alert.type === "out-of-stock" && "Out of Stock"}
                            {alert.type === "low-stock" && "Low Stock Warning"}
                            {alert.type === "overstocked" && "Overstock Notice"}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">{alert.message}</div>
                          <div className="text-xs text-gray-500 mt-2">{alert.timestamp.toLocaleString()}</div>
                        </div>
                      </div>
                      <Badge
                        variant={
                          alert.severity === "critical"
                            ? "destructive"
                            : alert.severity === "warning"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {alert.severity}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {alerts.length === 0 && (
                <Card>
                  <CardContent className="p-8 text-center">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">All Clear!</h3>
                    <p className="text-gray-600">No active alerts at this time.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Inventory Summary</CardTitle>
                  <CardDescription>Complete inventory overview</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Products:</span>
                      <span className="font-medium">{inventory.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active Products:</span>
                      <span className="font-medium">{activeProducts}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Value:</span>
                      <span className="font-medium">${totalValue.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Items:</span>
                      <span className="font-medium">{totalItems.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Low Stock Items:</span>
                      <span className="font-medium text-yellow-600">{lowStockCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Out of Stock:</span>
                      <span className="font-medium text-red-600">{outOfStockCount}</span>
                    </div>
                  </div>
                  <Button
                    className="w-full mt-4 bg-transparent"
                    variant="outline"
                    onClick={() => exportData("inventory")}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export Inventory
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Alert Summary</CardTitle>
                  <CardDescription>Current alert status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Alerts:</span>
                      <span className="font-medium">{alerts.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Critical:</span>
                      <span className="font-medium text-red-600">
                        {alerts.filter((a) => a.severity === "critical").length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Warning:</span>
                      <span className="font-medium text-yellow-600">
                        {alerts.filter((a) => a.severity === "warning").length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Info:</span>
                      <span className="font-medium text-blue-600">
                        {alerts.filter((a) => a.severity === "info").length}
                      </span>
                    </div>
                  </div>
                  <Button className="w-full mt-4 bg-transparent" variant="outline" onClick={() => exportData("alerts")}>
                    <Download className="h-4 w-4 mr-2" />
                    Export Alerts
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Performance Metrics</CardTitle>
                  <CardDescription>Key performance indicators</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Inventory Turnover:</span>
                      <span className="font-medium">4.2x</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stock Accuracy:</span>
                      <span className="font-medium text-green-600">98.5%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg. Stock Days:</span>
                      <span className="font-medium">45 days</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fill Rate:</span>
                      <span className="font-medium">96.8%</span>
                    </div>
                  </div>
                  <Button
                    className="w-full mt-4 bg-transparent"
                    variant="outline"
                    onClick={() => exportData("reports")}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Full Report
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Add Product Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
              <DialogDescription>Enter product details to add to inventory</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-name">Product Name *</Label>
                <Input
                  id="add-name"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter product name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-sku">SKU</Label>
                <Input
                  id="add-sku"
                  value={newProduct.sku}
                  onChange={(e) => setNewProduct((prev) => ({ ...prev, sku: e.target.value }))}
                  placeholder="Auto-generated if empty"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-category">Category *</Label>
                <Select
                  value={newProduct.category}
                  onValueChange={(value) => setNewProduct((prev) => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-supplier">Supplier *</Label>
                <Input
                  id="add-supplier"
                  value={newProduct.supplier}
                  onChange={(e) => setNewProduct((prev) => ({ ...prev, supplier: e.target.value }))}
                  placeholder="Enter supplier name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-quantity">Initial Quantity</Label>
                <Input
                  id="add-quantity"
                  type="number"
                  min="0"
                  value={newProduct.quantity}
                  onChange={(e) =>
                    setNewProduct((prev) => ({ ...prev, quantity: Number.parseInt(e.target.value) || 0 }))
                  }
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-price">Price *</Label>
                <Input
                  id="add-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={newProduct.price}
                  onChange={(e) =>
                    setNewProduct((prev) => ({ ...prev, price: Number.parseFloat(e.target.value) || 0 }))
                  }
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-minStock">Minimum Stock *</Label>
                <Input
                  id="add-minStock"
                  type="number"
                  min="0"
                  value={newProduct.minStock}
                  onChange={(e) =>
                    setNewProduct((prev) => ({ ...prev, minStock: Number.parseInt(e.target.value) || 0 }))
                  }
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-maxStock">Maximum Stock *</Label>
                <Input
                  id="add-maxStock"
                  type="number"
                  min="1"
                  value={newProduct.maxStock}
                  onChange={(e) =>
                    setNewProduct((prev) => ({ ...prev, maxStock: Number.parseInt(e.target.value) || 0 }))
                  }
                  placeholder="0"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="add-description">Description</Label>
                <Textarea
                  id="add-description"
                  value={newProduct.description}
                  onChange={(e) => setNewProduct((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter product description"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={addProduct}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Product Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Product</DialogTitle>
              <DialogDescription>Update product details</DialogDescription>
            </DialogHeader>
            {editingProduct && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Product Name *</Label>
                  <Input
                    id="edit-name"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct((prev) => (prev ? { ...prev, name: e.target.value } : null))}
                    placeholder="Enter product name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-sku">SKU *</Label>
                  <Input
                    id="edit-sku"
                    value={editingProduct.sku}
                    onChange={(e) => setEditingProduct((prev) => (prev ? { ...prev, sku: e.target.value } : null))}
                    placeholder="Enter SKU"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Category *</Label>
                  <Select
                    value={editingProduct.category}
                    onValueChange={(value) => setEditingProduct((prev) => (prev ? { ...prev, category: value } : null))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-supplier">Supplier *</Label>
                  <Input
                    id="edit-supplier"
                    value={editingProduct.supplier}
                    onChange={(e) => setEditingProduct((prev) => (prev ? { ...prev, supplier: e.target.value } : null))}
                    placeholder="Enter supplier name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-quantity">Quantity</Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    min="0"
                    value={editingProduct.quantity}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, quantity: Number.parseInt(e.target.value) || 0 } : null,
                      )
                    }
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-price">Price *</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, price: Number.parseFloat(e.target.value) || 0 } : null,
                      )
                    }
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-minStock">Minimum Stock *</Label>
                  <Input
                    id="edit-minStock"
                    type="number"
                    min="0"
                    value={editingProduct.minStock}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, minStock: Number.parseInt(e.target.value) || 0 } : null,
                      )
                    }
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-maxStock">Maximum Stock *</Label>
                  <Input
                    id="edit-maxStock"
                    type="number"
                    min="1"
                    value={editingProduct.maxStock}
                    onChange={(e) =>
                      setEditingProduct((prev) =>
                        prev ? { ...prev, maxStock: Number.parseInt(e.target.value) || 0 } : null,
                      )
                    }
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    value={editingProduct.description || ""}
                    onChange={(e) =>
                      setEditingProduct((prev) => (prev ? { ...prev, description: e.target.value } : null))
                    }
                    placeholder="Enter product description"
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={editProduct}>
                <Edit className="h-4 w-4 mr-2" />
                Update Product
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Product</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{productToDelete?.name}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => productToDelete && deleteProduct(productToDelete)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Product
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Toaster />
    </div>
  )
}
