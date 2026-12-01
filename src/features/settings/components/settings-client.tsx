"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { updateStoreSettings, type StoreSettingsInput } from "@/features/settings/actions"

interface SettingsClientProps {
  initialSettings: StoreSettingsInput
}

export function SettingsClient({ initialSettings }: SettingsClientProps) {
  const router = useRouter()
  const [form, setForm] = useState<StoreSettingsInput>(initialSettings)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await updateStoreSettings(form)
      if (res.error) toast.error(res.error)
      else {
        toast.success("Store settings saved")
        router.refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Store Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure store details, tax, and receipt printing preferences
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General & Receipt Configuration</CardTitle>
          <CardDescription>
            Changes only apply to new transactions; historical receipts remain unchanged.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="s-name">Store Name</Label>
              <Input
                id="s-name"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="s-addr">Store Address</Label>
              <Textarea
                id="s-addr"
                rows={2}
                value={form.storeAddress ?? ""}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="s-phone">Phone Number</Label>
                <Input
                  id="s-phone"
                  value={form.storePhone ?? ""}
                  onChange={(e) => setForm({ ...form, storePhone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-curr">Currency</Label>
                <select
                  id="s-curr"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="IDR">IDR (Indonesian Rupiah)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="SGD">SGD (Singapore Dollar)</option>
                  <option value="MYR">MYR (Malaysian Ringgit)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="s-tax-en">Enable Tax</Label>
                <p className="text-xs text-muted-foreground">Apply tax percentage on checkout</p>
              </div>
              <Switch
                id="s-tax-en"
                checked={form.taxEnabled}
                onCheckedChange={(checked) => setForm({ ...form, taxEnabled: checked })}
              />
            </div>

            {form.taxEnabled && (
              <div className="space-y-2">
                <Label htmlFor="s-tax-rate">Tax Rate (%)</Label>
                <Input
                  id="s-tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form.taxRate}
                  onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="s-paper">Receipt Paper Width</Label>
              <select
                id="s-paper"
                value={form.receiptPaperWidth}
                onChange={(e) =>
                  setForm({ ...form, receiptPaperWidth: e.target.value as "58mm" | "80mm" })
                }
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="80mm">80mm (Standard Thermal)</option>
                <option value="58mm">58mm (Compact Thermal)</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="s-footer">Receipt Footer Message</Label>
              <Textarea
                id="s-footer"
                rows={2}
                value={form.receiptFooter ?? ""}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
