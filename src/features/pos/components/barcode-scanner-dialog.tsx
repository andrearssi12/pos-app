"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser"
import { Camera, RefreshCw, AlertCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface BarcodeScannerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onScan: (barcode: string) => void
}

export function BarcodeScannerDialog({
  open,
  onOpenChange,
  onScan,
}: BarcodeScannerDialogProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const lastScannedRef = useRef<{ code: string; at: number } | null>(null)
  const onScanRef = useRef(onScan)
  onScanRef.current = onScan

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const handleVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el
    setVideoEl(el)
  }, [])

  const stopCamera = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.stop()
      controlsRef.current = null
    }
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
  }, [])

  useEffect(() => {
    if (!open) {
      stopCamera()
      return
    }
    if (!videoEl) return

    let cancelled = false
    const reader = new BrowserMultiFormatReader()

    async function init() {
      setError(null)
      setStarting(true)
      try {
        if (
          typeof window === "undefined" ||
          !navigator.mediaDevices ||
          typeof navigator.mediaDevices.getUserMedia !== "function"
        ) {
          setError(
            "Camera API is unavailable in this browser context. Camera scanning requires HTTPS (or http://localhost). Please use HTTPS or enter barcodes manually / with a USB scanner."
          )
          return
        }

        const handleDecode = (result: { getText: () => string } | undefined) => {
          if (!result) return
          const text = result.getText().trim()
          if (!text) return

          const now = Date.now()
          // Debounce / lockout: ignore duplicate reads within 1.5s
          if (
            lastScannedRef.current &&
            lastScannedRef.current.code === text &&
            now - lastScannedRef.current.at < 1500
          ) {
            return
          }

          lastScannedRef.current = { code: text, at: now }
          onScanRef.current(text)
        }

        let controls: IScannerControls
        if (selectedDeviceId) {
          controls = await reader.decodeFromVideoDevice(selectedDeviceId, videoEl!, handleDecode)
        } else {
          try {
            controls = await reader.decodeFromConstraints(
              { video: { facingMode: { ideal: "environment" } } },
              videoEl!,
              handleDecode
            )
          } catch {
            // Fallback for laptop webcams that reject facingMode constraints
            controls = await reader.decodeFromConstraints({ video: true }, videoEl!, handleDecode)
          }
        }

        if (cancelled) {
          controls.stop()
          return
        }
        controlsRef.current = controls

        // Populate camera selector after stream starts (safe if enumerateDevices is unsupported)
        if (typeof navigator.mediaDevices.enumerateDevices === "function") {
          try {
            const videoDevices = await BrowserMultiFormatReader.listVideoInputDevices()
            if (!cancelled && videoDevices.length > 0) {
              setDevices(videoDevices)
            }
          } catch {
            // Device enumeration is optional; scanning already works via constraints
          }
        }
      } catch (err) {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : String(err)
        if (/permission|notallowed|denied/i.test(msg)) {
          setError(
            "Camera permission was denied. Please allow camera access in your browser settings or use manual/USB barcode entry."
          )
        } else if (/notfound|devicenotfound|overconstrained/i.test(msg)) {
          setError("No camera device was found on this device.")
        } else if (/notreadable|in use|trackstart/i.test(msg)) {
          setError("Camera is currently in use by another application.")
        } else {
          setError(`Unable to start camera: ${msg}`)
        }
      } finally {
        if (!cancelled) setStarting(false)
      }
    }

    init()

    return () => {
      cancelled = true
      stopCamera()
    }
  }, [open, videoEl, selectedDeviceId, retryCount, stopCamera])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) stopCamera()
        onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Camera Barcode Scanner
          </DialogTitle>
          <DialogDescription>
            Point the camera at an EAN-13, EAN-8, UPC, Code 128, or Code 39 barcode.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {devices.length > 1 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Default Camera</option>
                {devices.map((d, idx) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p>{error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRetryCount((c) => c + 1)}
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Retry
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
              <video
                ref={handleVideoRef}
                className="h-full w-full object-cover"
                autoPlay
                muted
                playsInline
              />
              {/* Scanning target overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-28 w-64 rounded-lg border-2 border-primary/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white text-sm">
                  Starting camera...
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close Scanner
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
