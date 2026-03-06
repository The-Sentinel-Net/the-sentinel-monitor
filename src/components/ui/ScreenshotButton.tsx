import { useCallback, useState } from 'react'
import { useAppStore } from '../../store'

/**
 * Screenshot capture button.
 * Hides all UI overlays, captures the WebGL canvas at full resolution,
 * stamps a small watermark, and triggers a download.
 */
export function ScreenshotButton() {
  const [capturing, setCapturing] = useState(false)
  const currentDate = useAppStore((s) => s.currentDate)
  const selectedObject = useAppStore((s) => s.selectedObject)

  const capture = useCallback(async () => {
    setCapturing(true)

    // Small delay to let React hide UI elements
    await new Promise((r) => setTimeout(r, 120))

    try {
      const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
      if (!canvas) return

      // Create offscreen canvas for compositing
      const w = canvas.width
      const h = canvas.height
      const offscreen = document.createElement('canvas')
      offscreen.width = w
      offscreen.height = h
      const ctx = offscreen.getContext('2d')!

      // Draw the 3D scene
      ctx.drawImage(canvas, 0, 0)

      // Watermark
      const fmtDate = currentDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
      const label = `The Sentinel Network — ${selectedObject ?? 'Solar System'} — ${fmtDate}`

      const fontSize = Math.max(12, Math.floor(w / 100))
      ctx.font = `${fontSize}px monospace`
      ctx.textAlign = 'right'
      ctx.textBaseline = 'bottom'

      // Shadow for readability
      ctx.shadowColor = 'rgba(0,0,0,0.8)'
      ctx.shadowBlur = 4
      ctx.shadowOffsetX = 1
      ctx.shadowOffsetY = 1
      ctx.fillStyle = 'rgba(69, 162, 158, 0.7)'
      ctx.fillText(label, w - fontSize, h - fontSize * 0.6)

      // Download
      const link = document.createElement('a')
      link.download = `sentinel-${(selectedObject ?? 'solar-system').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${fmtDate.replace(/\s/g, '-')}.png`
      link.href = offscreen.toDataURL('image/png')
      link.click()
    } finally {
      setCapturing(false)
    }
  }, [currentDate, selectedObject])

  return (
    <>
      {/* Capture button */}
      <button
        onClick={capture}
        disabled={capturing}
        className="panel px-2 py-1 mono text-[10px] text-[var(--color-text-3)] hover:text-[var(--color-accent)] transition-colors cursor-pointer tracking-wider disabled:opacity-30"
      >
        {capturing ? '[ CAPTURING... ]' : '[ CAPTURE ]'}
      </button>

      {/* When capturing, hide all UI overlays */}
      {capturing && (
        <style>{`
          .fixed:not(canvas), .absolute:not(canvas) {
            visibility: hidden !important;
          }
          canvas {
            visibility: visible !important;
          }
        `}</style>
      )}
    </>
  )
}
