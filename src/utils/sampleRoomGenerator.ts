/**
 * Sample Room Generator
 * Creates procedurally-generated sample room images for fallback/demo purposes
 * Generates haunted home aesthetics: dark colors, spooky elements
 */

/**
 * Generate a sample room image as canvas data URL
 * Creates different room aesthetics based on roomNumber
 * 
 * Room 1: Living room (gray/purple with furniture silhouettes)
 * Room 2: Bedroom (dark blue with bed outline)
 * Room 3: Kitchen (dark browns/reds with counter shapes)
 * Room 4: Library (dark purples with bookshelf silhouettes)
 */
export function generateSampleRoomImage(roomNumber: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  const ctx = canvas.getContext('2d')

  if (!ctx) throw new Error('Failed to get canvas context')

  // Base haunted atmosphere: dark background with variations per room
  let baseColor: string
  let accentColor: string

  switch (roomNumber) {
    case 1: // Living Room - Gray/Purple theme
      baseColor = '#2a2540'
      accentColor = '#6b5b95'
      drawLivingRoom(ctx, baseColor, accentColor)
      break
    case 2: // Bedroom - Blue theme
      baseColor = '#1a2a3a'
      accentColor = '#3a5a8a'
      drawBedroom(ctx, baseColor, accentColor)
      break
    case 3: // Kitchen - Red/Brown theme
      baseColor = '#3a2820'
      accentColor = '#8b4513'
      drawKitchen(ctx, baseColor, accentColor)
      break
    case 4: // Library - Purple theme
      baseColor = '#3a2a4a'
      accentColor = '#8a5b9a'
      drawLibrary(ctx, baseColor, accentColor)
      break
    default:
      baseColor = '#2a2a3a'
      accentColor = '#6a6a8a'
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, 1920, 1080)
  }

  // Apply haunted effects to all rooms
  applyHauntedEffects(ctx, 1920, 1080)

  return canvas.toDataURL('image/png')
}

/**
 * Draw living room with furniture silhouettes
 */
function drawLivingRoom(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  accentColor: string
) {
  // Background
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 1920, 1080)

  // Gradient overlay for depth
  const gradient = ctx.createLinearGradient(0, 0, 0, 1080)
  gradient.addColorStop(0, `${accentColor}20`)
  gradient.addColorStop(1, `${baseColor}80`)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1920, 1080)

  // Couch silhouette
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(200, 600, 800, 300)
  ctx.fillStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(200, 600, 800, 300)

  // Coffee table
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(400, 500, 400, 80)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(400, 500, 400, 80)

  // Window frame (dark, suggesting outside darkness)
  ctx.fillStyle = '#050510'
  ctx.fillRect(1200, 100, 650, 400)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 4
  ctx.strokeRect(1200, 100, 650, 400)
  // Window panes
  ctx.strokeRect(1200, 100, 325, 200)
  ctx.strokeRect(1200, 300, 325, 200)
  ctx.strokeRect(1525, 100, 325, 200)
  ctx.strokeRect(1525, 300, 325, 200)

  // Door frame
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(100, 200, 200, 600)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(100, 200, 200, 600)
}

/**
 * Draw bedroom with bed silhouette
 */
function drawBedroom(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  accentColor: string
) {
  // Background
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 1920, 1080)

  // Gradient overlay
  const gradient = ctx.createLinearGradient(0, 0, 1920, 1080)
  gradient.addColorStop(0, `${accentColor}30`)
  gradient.addColorStop(1, `${baseColor}70`)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1920, 1080)

  // Bed frame
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(600, 300, 800, 500)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 4
  ctx.strokeRect(600, 300, 800, 500)

  // Pillow
  ctx.fillStyle = '#2a2a4a'
  ctx.fillRect(650, 320, 300, 150)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(650, 320, 300, 150)

  // Nightstand
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(400, 400, 150, 200)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(400, 400, 150, 200)

  // Mirror on wall
  ctx.fillStyle = '#050510'
  ctx.fillRect(1400, 150, 400, 500)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(1400, 150, 400, 500)

  // Window (small, curtained)
  ctx.fillStyle = '#050510'
  ctx.fillRect(100, 100, 300, 350)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(100, 100, 300, 350)
}

/**
 * Draw kitchen with counter and stove silhouettes
 */
function drawKitchen(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  accentColor: string
) {
  // Background
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 1920, 1080)

  // Gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 1080)
  gradient.addColorStop(0, `${accentColor}25`)
  gradient.addColorStop(1, baseColor)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1920, 1080)

  // Counter top
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(100, 600, 1700, 400)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(100, 600, 1700, 400)

  // Stove/range
  ctx.fillStyle = '#050510'
  ctx.fillRect(400, 650, 350, 300)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(400, 650, 350, 300)
  // Burners
  ctx.fillStyle = accentColor
  ctx.beginPath()
  ctx.arc(475, 700, 25, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(650, 700, 25, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(475, 850, 25, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(650, 850, 25, 0, Math.PI * 2)
  ctx.fill()

  // Refrigerator
  ctx.fillStyle = '#050510'
  ctx.fillRect(900, 500, 300, 500)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(900, 500, 300, 500)

  // Sink
  ctx.fillStyle = '#050510'
  ctx.fillRect(1350, 650, 250, 200)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(1350, 650, 250, 200)

  // Upper cabinets
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(100, 150, 1700, 200)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  for (let i = 0; i < 8; i++) {
    ctx.strokeRect(100 + i * 220, 150, 200, 200)
  }
}

/**
 * Draw library with bookshelf silhouettes
 */
function drawLibrary(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  accentColor: string
) {
  // Background
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 1920, 1080)

  // Gradient overlay
  const gradient = ctx.createLinearGradient(0, 0, 1920, 1080)
  gradient.addColorStop(0, `${accentColor}35`)
  gradient.addColorStop(1, baseColor)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1920, 1080)

  // Left bookshelf
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(50, 100, 400, 850)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(50, 100, 400, 850)

  // Bookshelf shelves and books (left)
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 200 + shelf * 150
    ctx.strokeStyle = accentColor
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(50, y)
    ctx.lineTo(450, y)
    ctx.stroke()

    // Books on shelf
    ctx.fillStyle = accentColor
    for (let book = 0; book < 4; book++) {
      ctx.fillRect(100 + book * 80, y + 10, 70, 100)
    }
  }

  // Right bookshelf
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(1470, 100, 400, 850)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(1470, 100, 400, 850)

  // Bookshelf shelves and books (right)
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 200 + shelf * 150
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(1470, y)
    ctx.lineTo(1870, y)
    ctx.stroke()

    // Books on shelf
    for (let book = 0; book < 4; book++) {
      ctx.fillRect(1520 + book * 80, y + 10, 70, 100)
    }
  }

  // Central reading chair
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(800, 500, 320, 350)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 3
  ctx.strokeRect(800, 500, 320, 350)

  // Small table
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(600, 650, 150, 150)
  ctx.strokeStyle = accentColor
  ctx.lineWidth = 2
  ctx.strokeRect(600, 650, 150, 150)
}

/**
 * Apply haunted effects to canvas
 * Adds: vignette, fog overlay, color shift, subtle distortion
 */
function applyHauntedEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  // 1. Vignette - darkened edges
  const vignetteGradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.max(width, height)
  )
  vignetteGradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vignetteGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.2)')
  vignetteGradient.addColorStop(1, 'rgba(0, 0, 0, 0.5)')

  ctx.fillStyle = vignetteGradient
  ctx.fillRect(0, 0, width, height)

  // 2. Subtle fog overlay
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.fillRect(0, 0, width, height)

  // 3. Blue-shift for cold, eerie tone
  ctx.fillStyle = 'rgba(100, 150, 200, 0.05)'
  ctx.fillRect(0, 0, width, height)
}

/**
 * Load sample room image from public/images directory
 * Fallback to generated image if file not found
 */
export async function loadSampleRoomImage(roomNumber: number): Promise<string> {
  const filename = `/images/sampleRoom${roomNumber}.jpg`

  try {
    // Try to fetch the image to verify it exists
    const response = await fetch(filename)
    if (response.ok) {
      return filename
    }
  } catch (error) {
    // File not found or fetch error - fall back to generated
  }

  // Fall back to procedurally generated image
  return generateSampleRoomImage(roomNumber)
}
