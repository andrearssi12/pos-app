"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createProduct, updateProduct } from "@/features/products/actions"

const formSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  barcode: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  categoryId: z.string().min(1, "Category is required"),
  purchasePrice: z.coerce.number().min(0),
  sellingPrice: z.coerce.number().min(0),
  stock: z.coerce.number().int().min(0),
  minimumStock: z.coerce.number().int().min(0),
  unit: z.string().min(1, "Unit is required"),
  imageUrl: z.string().optional(),
  isActive: z.boolean(),
})

type FormValues = z.infer<typeof formSchema>

interface ProductFormProps {
  categories: { id: string; name: string }[]
  initialData?: {
    id: string
    sku: string
    barcode: string | null
    name: string
    description: string | null
    categoryId: string
    purchasePrice: number
    sellingPrice: number
    stock: number
    minimumStock: number
    unit: string
    imageUrl: string | null
    isActive: boolean
  }
}

export function ProductForm({ categories, initialData }: ProductFormProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const isEdit = !!initialData

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: initialData
      ? {
          sku: initialData.sku,
          barcode: initialData.barcode ?? "",
          name: initialData.name,
          description: initialData.description ?? "",
          categoryId: initialData.categoryId,
          purchasePrice: initialData.purchasePrice,
          sellingPrice: initialData.sellingPrice,
          stock: initialData.stock,
          minimumStock: initialData.minimumStock,
          unit: initialData.unit,
          imageUrl: initialData.imageUrl ?? "",
          isActive: initialData.isActive,
        }
      : {
          sku: "",
          barcode: "",
          name: "",
          description: "",
          categoryId: categories[0]?.id ?? "",
          purchasePrice: 0,
          sellingPrice: 0,
          stock: 0,
          minimumStock: 5,
          unit: "pcs",
          imageUrl: "",
          isActive: true,
        },
  })

  const isActive = watch("isActive")

  async function onSubmit(values: FormValues) {
    setSubmitting(true)
    try {
      const res = isEdit
        ? await updateProduct(initialData.id, {
            sku: values.sku,
            barcode: values.barcode || null,
            name: values.name,
            description: values.description || null,
            categoryId: values.categoryId,
            purchasePrice: values.purchasePrice,
            sellingPrice: values.sellingPrice,
            minimumStock: values.minimumStock,
            unit: values.unit,
            imageUrl: values.imageUrl || null,
            isActive: values.isActive,
          })
        : await createProduct({
            ...values,
            barcode: values.barcode || null,
            description: values.description || null,
            imageUrl: values.imageUrl || null,
          })

      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success(isEdit ? "Product updated" : "Product created")
        router.push("/products")
        router.refresh()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" render={<Link href="/products" />}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isEdit ? "Edit Product" : "New Product"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEdit ? "Update product details and pricing" : "Add a new sellable product to your catalog"}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sku">SKU *</Label>
                <Input id="sku" placeholder="ELEC-001" {...register("sku")} />
                {errors.sku && <p className="text-xs text-destructive">{errors.sku.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="barcode">Barcode (EAN-13 / UPC / Code128)</Label>
                <Input id="barcode" placeholder="8901234567890" {...register("barcode")} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input id="name" placeholder="Mineral Water 600ml" {...register("name")} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category *</Label>
                <select
                  id="categoryId"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  {...register("categoryId")}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="text-xs text-destructive">{errors.categoryId.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={3} {...register("description")} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Purchase Price (Cost) *</Label>
                <Input id="purchasePrice" type="number" min="0" step="1" {...register("purchasePrice")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price (Retail) *</Label>
                <Input id="sellingPrice" type="number" min="0" step="1" {...register("sellingPrice")} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="stock">
                  {isEdit ? "Current Stock (adjust in Inventory)" : "Initial Stock *"}
                </Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  disabled={isEdit}
                  {...register("stock")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minimumStock">Minimum Stock Alert *</Label>
                <Input id="minimumStock" type="number" min="0" {...register("minimumStock")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit *</Label>
                <Input id="unit" placeholder="pcs / bottle / box" {...register("unit")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL (optional)</Label>
              <Input id="imageUrl" placeholder="https://..." {...register("imageUrl")} />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="isActive" className="text-sm font-medium">Active Status</Label>
                <p className="text-xs text-muted-foreground">
                  Inactive products cannot be sold at POS
                </p>
              </div>
              <Switch
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setValue("isActive", checked)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" render={<Link href="/products" />}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEdit ? "Save Changes" : "Create Product"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
