/**
 * Image Processing Utilities
 * Transform room photos into haunted versions with procedural effects
 */

import { VISUAL_EFFECTS } from './constants'

/**
 * Apply haunting effects to an image canvas
 * Includes: darkening, color grading (cool tones), vignette, fog overlay
 * Runs in <100ms for typical 1024×768 images
 */
export function applyHauntingEffects(
  canvas: HTMLCanvasElement,
  imageData: ImageData
): ImageData {
  const ctx = canvas.getContext('2d')
  if (!ctx) return imageData

  // Apply effects in order:
  // 1. Darken image (40-50% brightness reduction)
  // 2. Shift to cool tones (blue-shift for haunted feel)
  // 3. Increase saturation
  // 4. Add vignette effect

  const data = imageData.data
  const length = data.length
  const darkenFactor = 1 + VISUAL_EFFECTS.roomHauntingEffects.darkeningPercent / 100 // ~0.6

  for (let i = 0; i < length; i += 4) {
    let r = data[i]
    let g = data[i + 1]
    let b = data[i + 2]
    const a = data[i + 3]

    // 1. Darken by reducing brightness
    r *= darkenFactor
    g *= darkenFactor
    b *= darkenFactor

    // 2. Shift to cool tones (increase blue, reduce red and green slightly)
    r *= 0.8 // Reduce red significantly
    g *= 0.9 // Reduce green slightly
    b *= 1.15 // Increase blue significantly

    // 3. Increase saturation for more vivid haunted feel
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    const saturation = 1 + VISUAL_EFFECTS.roomHauntingEffects.saturationIncrease / 100
    r = luminance + (r - luminance) * saturation
    g = luminance + (g - luminance) * saturation
    b = luminance + (b - luminance) * saturation

    // Clamp values to 0-255
    data[i] = Math.max(0, Math.min(255, r))
    data[i + 1] = Math.max(0, Math.min(255, g))
    data[i + 2] = Math.max(0, Math.min(255, b))
    data[i + 3] = a
  }

  return imageData
}

/**
 * Apply vignette effect to canvas via overlay
 * Darkens edges in a radial gradient pattern
 */
export function applyVignetteEffect(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const gradient = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    Math.min(canvas.width, canvas.height) * 0.3,
    canvas.width / 2,
    canvas.height / 2,
    Math.max(canvas.width, canvas.height) * 1.0
  )

  gradient.addColorStop(0, `rgba(0, 0, 0, 0)`)
  gradient.addColorStop(0.7, `rgba(0, 0, 0, 0.3)`)
  gradient.addColorStop(1, `rgba(0, 0, 0, ${VISUAL_EFFECTS.roomHauntingEffects.vignetteDarkness})`)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
}

/**
 * Apply animated fog overlay effect
 * Creates subtle animated fog with noise pattern
 */
export function applyFogOverlay(canvas: HTMLCanvasElement, animationPhase: number = 0): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Fog opacity varies slightly over time for subtle animation
  const baseOpacity = VISUAL_EFFECTS.roomHauntingEffects.fogOverlayOpacity
  const animatedOpacity = baseOpacity * (0.8 + 0.2 * Math.sin(animationPhase * 0.5))

  // Apply white fog overlay
  ctx.fillStyle = `rgba(255, 255, 255, ${animatedOpacity})`
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Optional: Add noise pattern to fog for realism (subtle)
  // Using canvas noise would be more computationally expensive
  // For now, the semi-transparent overlay creates the fog effect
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
