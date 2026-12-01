"use client"

import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatEnumLabel } from "@/lib/utils"
import type { MovementRow } from "@/features/inventory/types"

interface InventoryMovementsTableProps {
  movements: MovementRow[]
}

export function InventoryMovementsTable({ movements }: InventoryMovementsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent Inventory Movements</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Delta</TableHead>
              <TableHead className="text-right">Before → After</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {format(new Date(m.createdAt), "dd MMM yyyy HH:mm")}
                </TableCell>
                <TableCell className="font-medium">{m.product.name}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-[10px]">
                    {formatEnumLabel(m.movementType)}
                  </Badge>
                </TableCell>
                <TableCell
                  className={`text-right font-semibold ${
                    m.quantityDelta > 0 ? "text-emerald-600" : "text-destructive"
                  }`}
                >
                  {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                </TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">
                  {m.previousStock} → {m.resultingStock}
                </TableCell>
                <TableCell className="text-sm">{m.user.name}</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                  {m.reason || "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
