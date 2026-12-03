/**
 * Room image loader
 * Converts a player's uploaded photo (or a sample room URL/data URL) into
 * room-sized ImageData with the haunting effects applied.
 * Browser-only: uses Image, canvas and object URLs.
 */

import { GAME_CONFIG } from './constants'
import { applyHauntingEffects } from './imageProcessing'

export type RoomImageSource = File | string

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode room image'))
    img.src = src
  })
}

/**
 * Draw a source image into a room-sized canvas (cover-fit, centered),
 * then apply the haunted color grade and return the pixel data.
 */
export async function toRoomImageData(source: RoomImageSource): Promise<ImageData> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source)

  try {
    const img = await loadImage(url)

    const width = GAME_CONFIG.canvasWidth
    const height = GAME_CONFIG.canvasHeight
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')

    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
    const drawWidth = img.naturalWidth * scale
    const drawHeight = img.naturalHeight * scale
    ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)

    const pixels = ctx.getImageData(0, 0, width, height)
    return applyHauntingEffects(canvas, pixels)
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url)
  }
}

/**
 * Build one ImageData per room. When fewer photos than rooms are supplied,
 * the photos repeat in order so every room has a background.
 */
export async function buildRoomImages(sources: RoomImageSource[], roomCount: number): Promise<ImageData[]> {
  if (sources.length === 0) throw new Error('No room images supplied')

  const unique = await Promise.all(sources.map(toRoomImageData))
  return Array.from({ length: roomCount }, (_, i) => unique[i % unique.length])
}
