import { format } from "date-fns"
import { formatCurrency, formatEnumLabel } from "@/lib/utils"
import type { ReceiptData, ReceiptStoreInfo } from "@/features/transactions/types/receipt"

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** Build a standalone thermal-sized HTML document for receipt printing and PDF export. */
export function buildReceiptPrintHtml(transaction: ReceiptData, store: ReceiptStoreInfo): string {
  const paperWidth = store.receiptPaperWidth
  const is58mm = paperWidth === "58mm"
  const formattedDate = format(new Date(transaction.createdAt), "dd/MM/yyyy HH:mm")
  const paymentLabel = formatEnumLabel(transaction.paymentMethod)

  const itemsHtml = transaction.items
    .map(
      (item) => `
        <div class="item">
          <div class="item-name">${escapeHtml(item.productNameSnapshot)}</div>
          <div class="row">
            <span>${item.quantity} x ${escapeHtml(formatCurrency(item.sellingPriceSnapshot, store.currency))}</span>
            <span class="bold">${escapeHtml(formatCurrency(item.lineSubtotal, store.currency))}</span>
          </div>
          ${
            item.discountAmount > 0
              ? `<div class="row muted"><span>Item disc.</span><span>-${escapeHtml(
                  formatCurrency(item.discountAmount, store.currency)
                )}</span></div>`
              : ""
          }
        </div>
      `
    )
    .join("")

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(transaction.transactionNumber)}</title>
  <style id="receipt-page-size">
    @page {
      size: ${paperWidth} 200mm;
      margin: 0;
    }
  </style>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
    }
    body {
      padding: 2mm;
      width: ${paperWidth};
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: ${is58mm ? "11px" : "12px"};
      line-height: 1.35;
      color: #000;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .uppercase { text-transform: uppercase; }
    .muted { color: #333; font-size: 0.92em; }
    .section {
      padding: 6px 0;
      border-bottom: 1px dashed #666;
    }
    .section:last-child { border-bottom: none; }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    .item { margin-bottom: 5px; }
    .item:last-child { margin-bottom: 0; }
    .item-name { font-weight: 600; word-break: break-word; }
    .total-row {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
      font-size: 1.15em;
      padding-top: 4px;
      margin-top: 4px;
      border-top: 1px dotted #999;
    }
  </style>
</head>
<body>
  <div class="section center">
    <div class="bold uppercase" style="font-size:1.15em;">${escapeHtml(store.storeName)}</div>
    ${store.storeAddress ? `<div class="muted">${escapeHtml(store.storeAddress)}</div>` : ""}
    ${store.storePhone ? `<div class="muted">Tel: ${escapeHtml(store.storePhone)}</div>` : ""}
  </div>

  <div class="section">
    <div class="row"><span class="muted">No</span><span class="bold">${escapeHtml(transaction.transactionNumber)}</span></div>
    <div class="row"><span class="muted">Date</span><span>${escapeHtml(formattedDate)}</span></div>
    <div class="row"><span class="muted">Cashier</span><span>${escapeHtml(transaction.cashierName)}</span></div>
    ${
      transaction.status !== "COMPLETED"
        ? `<div class="row bold"><span>STATUS</span><span>${escapeHtml(transaction.status)}</span></div>`
        : ""
    }
  </div>

  <div class="section">${itemsHtml}</div>

  <div class="section">
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatCurrency(transaction.subtotal, store.currency))}</span></div>
    ${
      transaction.discountAmount > 0
        ? `<div class="row"><span>Discount</span><span>-${escapeHtml(
            formatCurrency(transaction.discountAmount, store.currency)
          )}</span></div>`
        : ""
    }
    ${
      transaction.taxAmount > 0
        ? `<div class="row"><span>Tax</span><span>${escapeHtml(
            formatCurrency(transaction.taxAmount, store.currency)
          )}</span></div>`
        : ""
    }
    <div class="total-row">
      <span>TOTAL</span>
      <span>${escapeHtml(formatCurrency(transaction.totalAmount, store.currency))}</span>
    </div>
  </div>

  <div class="section">
    <div class="row"><span>${escapeHtml(paymentLabel)}</span><span>${escapeHtml(
      formatCurrency(transaction.amountPaid, store.currency)
    )}</span></div>
    ${
      transaction.changeAmount > 0
        ? `<div class="row bold"><span>Change</span><span>${escapeHtml(
            formatCurrency(transaction.changeAmount, store.currency)
          )}</span></div>`
        : ""
    }
  </div>

  ${
    store.receiptFooter
      ? `<div class="section center muted" style="white-space:pre-line;">${escapeHtml(
          store.receiptFooter
        )}</div>`
      : ""
  }
</body>
</html>`
}

function applyDynamicPageSizeAndPrint(
  targetWindow: Window,
  paperWidth: string,
  onDone?: () => void
): void {
  const doc = targetWindow.document
  const bodyHeightPx = Math.max(
    doc.body.scrollHeight,
    Math.ceil(doc.body.getBoundingClientRect().height)
  )
  // Convert CSS px (96 DPI) to mm and add a small buffer to prevent trailing blank page
  const pageHeightMm = Math.max(40, Math.ceil((bodyHeightPx * 25.4) / 96) + 2)

  const pageStyle = doc.getElementById("receipt-page-size")
  if (pageStyle) {
    pageStyle.textContent = `@page { size: ${paperWidth} ${pageHeightMm}mm; margin: 0; }`
  }

  targetWindow.focus()
  targetWindow.print()
  onDone?.()
}

/** Open an isolated print window (with offscreen iframe fallback) sized to the receipt content. */
export function printReceipt(transaction: ReceiptData, store: ReceiptStoreInfo): void {
  const paperWidth = store.receiptPaperWidth
  const html = buildReceiptPrintHtml(transaction, store)

  const printWindow = window.open("", "pos_receipt_print", "width=420,height=680")
  if (printWindow) {
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.onafterprint = () => {
      printWindow.close()
    }
    setTimeout(() => {
      applyDynamicPageSizeAndPrint(printWindow, paperWidth)
    }, 100)
    return
  }

  // Fallback to offscreen iframe with real dimensions if popups are blocked
  const iframe = document.createElement("iframe")
  iframe.style.position = "fixed"
  iframe.style.left = "-9999px"
  iframe.style.top = "0"
  iframe.style.width = "380px"
  iframe.style.height = "680px"
  iframe.style.border = "0"
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    if (iframe.contentWindow) {
      applyDynamicPageSizeAndPrint(iframe.contentWindow, paperWidth, () => {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe)
          }
        }, 1500)
      })
    }
  }, 150)
}
