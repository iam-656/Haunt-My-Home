/**
 * Image Processing Utilities
 * Transform room photos into haunted versions
 */

import { VISUAL_EFFECTS } from './constants'

/**
 * Apply haunting effects to an image canvas
 */
export function applyHauntingEffects(
  canvas: HTMLCanvasElement,
  imageData: ImageData
): ImageData {
  const ctx = canvas.getContext('2d')
  if (!ctx) return imageData

  // Apply effects in order:
  // 1. Darken image
  // 2. Increase saturation and shift to cool tones
  // 3. Apply vignette

  const data = imageData.data
  const length = data.length

  for (let i = 0; i < length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]

    // 1. Darken by reducing brightness
    const darkenFactor = 1 + VISUAL_EFFECTS.roomHauntingEffects.darkeningPercent / 100
    data[i] = Math.max(0, r * darkenFactor)
    data[i + 1] = Math.max(0, g * darkenFactor)
    data[i + 2] = Math.max(0, b * darkenFactor)

    // 2. Shift to cool tones (increase blue, reduce red)
    data[i] *= 0.85 // Reduce red
    data[i + 1] *= 0.9 // Slightly reduce green
    data[i + 2] *= 1.1 // Increase blue

    data[i + 3] = a // Keep alpha
  }

  return imageData
}

/**
 * Load an image file and convert to canvas
 */
export async function loadImage(file: File): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        ctx.drawImage(img, 0, 0)
        resolve(canvas)
      }
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = e.target?.result as string
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Resize image to max dimensions
 */
export function resizeImage(
  canvas: HTMLCanvasElement,
  maxWidth: number,
  maxHeight: number
): HTMLCanvasElement {
  if (canvas.width <= maxWidth && canvas.height <= maxHeight) {
    return canvas
  }

  const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height)
  const newCanvas = document.createElement('canvas')
  newCanvas.width = canvas.width * scale
  newCanvas.height = canvas.height * scale

  const ctx = newCanvas.getContext('2d')
  if (!ctx) return canvas

  ctx.drawImage(canvas, 0, 0, newCanvas.width, newCanvas.height)
  return newCanvas
}

/**
 * Generate placeholder haunted room image (for demo)
 */
export function generatePlaceholderRoom(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  // Dark background
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#1a1a2e')
  gradient.addColorStop(1, '#0f0f1e')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  // Add some texture
  for (let i = 0; i < 100; i++) {
    const x = Math.random() * width
    const y = Math.random() * height
    const size = Math.random() * 50 + 20

    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.05})`
    ctx.fillRect(x, y, size, size)
  }

  // Vignette
  const vignetteGradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height))
  vignetteGradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vignetteGradient.addColorStop(1, `rgba(0, 0, 0, ${VISUAL_EFFECTS.roomHauntingEffects.vignetteDarkness})`)
  ctx.fillStyle = vignetteGradient
  ctx.fillRect(0, 0, width, height)

  return canvas
}
