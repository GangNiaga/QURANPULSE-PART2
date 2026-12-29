'use client'

import { useMemo } from 'react'
import { generateQrMatrix } from '@/lib/tng-qr'

interface TngQrCodeSvgProps {
  payload: string
  size?: number
  className?: string
  ariaLabel?: string
}

/**
 * Crisp SVG renderer for a deterministic EMVCo DuitNow / TNG eWallet QR matrix
 * with a centered TnG + DuitNow emblem pocket.
 */
export function TngQrCodeSvg({
  payload,
  size = 200,
  className,
  ariaLabel = 'Kod QR DuitNow Touch n Go eWallet',
}: TngQrCodeSvgProps) {
  const matrix = useMemo(() => generateQrMatrix(payload, 25), [payload])
  const dim = matrix.length
  const quietZone = 2
  const viewBoxSize = dim + quietZone * 2

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label={ariaLabel}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect x={0} y={0} width={viewBoxSize} height={viewBoxSize} fill="#ffffff" rx={1.2} />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={c + quietZone}
              y={r + quietZone}
              width={1}
              height={1}
              fill="#0b1b3a"
            />
          ) : null
        )
      )}

      {/* Centered TnG / DuitNow Emblem inside reserved 5x5 pocket */}
      <g shapeRendering="geometricPrecision">
        <rect
          x={quietZone + Math.floor(dim / 2) - 2.35}
          y={quietZone + Math.floor(dim / 2) - 2.35}
          width={4.7}
          height={4.7}
          rx={1.1}
          fill="#ffffff"
          stroke="#005ABF"
          strokeWidth={0.32}
        />
        <rect
          x={quietZone + Math.floor(dim / 2) - 1.9}
          y={quietZone + Math.floor(dim / 2) - 1.9}
          width={3.8}
          height={3.8}
          rx={0.8}
          fill="#005ABF"
        />
        <text
          x={quietZone + Math.floor(dim / 2)}
          y={quietZone + Math.floor(dim / 2) + 0.55}
          textAnchor="middle"
          fill="#ffffff"
          fontSize="1.65"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          TnG
        </text>
      </g>
    </svg>
  )
}

/**
 * Generates and downloads a crisp branded PNG image of the DuitNow / TNG QR card
 * so single-phone users can tap "Simpan Gambar QR" and scan from Gallery in TnG eWallet.
 */
export function downloadTngQrPng(params: {
  payload: string
  amountRm: number
  title: string
  merchantName: string
  referenceNo: string
}): boolean {
  if (typeof document === 'undefined') return false
  try {
    const matrix = generateQrMatrix(params.payload, 25)
    const dim = matrix.length
    const width = 720
    const height = 880
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    // Clean white card background
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    // Top DuitNow / TnG dual header bar
    ctx.fillStyle = '#005ABF'
    ctx.fillRect(0, 0, width, 128)
    ctx.fillStyle = '#ED2E67'
    ctx.fillRect(0, 120, width, 8)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText("Touch 'n Go eWallet · DuitNow QR", width / 2, 58)

    ctx.font = '600 20px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#dbeafe'
    ctx.fillText('Imbas dari Galeri dalam app TnG / MAE / Bank', width / 2, 96)

    // Draw QR matrix centered
    const qrBoxSize = 460
    const moduleSize = Math.floor(qrBoxSize / (dim + 4))
    const actualQrSize = moduleSize * (dim + 4)
    const startX = Math.floor((width - actualQrSize) / 2)
    const startY = 166

    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(startX - 12, startY - 12, actualQrSize + 24, actualQrSize + 24)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.strokeRect(startX - 12, startY - 12, actualQrSize + 24, actualQrSize + 24)

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(startX, startY, actualQrSize, actualQrSize)

    ctx.fillStyle = '#0b1b3a'
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(
            startX + (c + 2) * moduleSize,
            startY + (r + 2) * moduleSize,
            moduleSize,
            moduleSize
          )
        }
      }
    }

    // Center TnG badge
    const centerBox = moduleSize * 4.6
    const cx = startX + actualQrSize / 2
    const cy = startY + actualQrSize / 2
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(cx - centerBox / 2, cy - centerBox / 2, centerBox, centerBox)
    ctx.fillStyle = '#005ABF'
    ctx.fillRect(cx - centerBox / 2 + 5, cy - centerBox / 2 + 5, centerBox - 10, centerBox - 10)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TnG', cx, cy + 1)

    // Amount + Details footer
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif'
    ctx.fillText(`RM ${params.amountRm.toFixed(2)}`, width / 2, 704)

    ctx.fillStyle = '#334155'
    ctx.font = '600 22px system-ui, -apple-system, sans-serif'
    ctx.fillText(params.title.slice(0, 44), width / 2, 748)

    ctx.fillStyle = '#64748b'
    ctx.font = '500 18px system-ui, -apple-system, sans-serif'
    ctx.fillText(params.merchantName.slice(0, 48), width / 2, 784)

    ctx.fillStyle = '#005ABF'
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace'
    ctx.fillText(`Rujukan: ${params.referenceNo}`, width / 2, 828)

    const url = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = url
    link.download = `duitnow-tng-${params.referenceNo.toLowerCase()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return true
  } catch {
    return false
  }
}

/**
 * Plays a gentle two-tone crystalline confirmation chime via Web Audio API.
 * Safe no-op when unsupported or reduced-motion is preferred.
 */
export function playTngSuccessChime(reducedMotion: boolean): void {
  if (reducedMotion || typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const notes = [
      { freq: 880, start: 0, dur: 0.14 },
      { freq: 1318.5, start: 0.11, dur: 0.28 },
    ]
    for (const note of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(note.freq, now + note.start)
      gain.gain.setValueAtTime(0.0001, now + note.start)
      gain.gain.exponentialRampToValueAtTime(0.08, now + note.start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + note.start)
      osc.stop(now + note.start + note.dur + 0.02)
    }

    setTimeout(() => {
      void ctx.close().catch(() => {})
    }, 500)
  } catch {
    // Ignore audio context restrictions
  }
}
