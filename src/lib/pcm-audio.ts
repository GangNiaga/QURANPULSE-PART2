/**
 * Pure PCM audio conversion helpers for Gemini Live API:
 * - Microphone input: 16kHz mono 16-bit signed little-endian PCM
 * - Model audio output: 24kHz mono 16-bit signed little-endian PCM
 */

export function float32ToInt16Pcm(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length)
  for (let i = 0; i < input.length; i++) {
    const clamped = Math.max(-1, Math.min(1, input[i]))
    output[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
  }
  return output
}

export function int16PcmToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length))
    binary += String.fromCharCode(...sub)
  }
  if (typeof btoa === 'function') {
    return btoa(binary)
  }
  return Buffer.from(bytes).toString('base64')
}

export function float32ToBase64Pcm16(input: Float32Array): string {
  return int16PcmToBase64(float32ToInt16Pcm(input))
}

export function base64ToFloat32Pcm(base64: string): Float32Array {
  let bytes: Uint8Array
  if (typeof atob === 'function') {
    const binary = atob(base64)
    bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
  } else {
    const buf = Buffer.from(base64, 'base64')
    bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
  }

  const sampleCount = Math.floor(bytes.byteLength / 2)
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2)
  const floats = new Float32Array(sampleCount)
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 0x8000
  }
  return floats
}

/**
 * Computes normalized audio level (0..1) from a Float32Array PCM frame for UI meters.
 */
export function computeRmsLevel(input: Float32Array): number {
  if (input.length === 0) return 0
  let sumSquares = 0
  for (let i = 0; i < input.length; i++) {
    sumSquares += input[i] * input[i]
  }
  const rms = Math.sqrt(sumSquares / input.length)
  return Math.max(0, Math.min(1, rms * 3.5))
}
