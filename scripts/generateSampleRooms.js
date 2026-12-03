/**
 * Generate sample room images for fallback demo
 * Creates haunted home room aesthetics as simple PNG images
 * Runs as part of build process
 */

const fs = require('fs')
const path = require('path')

const imagesDir = path.join(__dirname, '..', 'public', 'images')

// Ensure images directory exists
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true })
  console.log(`📁 Created images directory: ${imagesDir}`)
}

/**
 * Create a minimal valid PNG image
 * Uses base64 encoded placeholder PNG for each room
 * PNG: 1920x1080, solid color with vignette effect
 */
function createPlaceholderPNG(roomNumber) {
  // PNG header + minimal image data
  // Each room has a different base color
  const colors = {
    1: { r: 42, g: 37, b: 64 },     // Purple-gray (Living Room)
    2: { r: 26, g: 42, b: 58 },     // Dark blue (Bedroom)
    3: { r: 58, g: 40, b: 32 },     // Brown (Kitchen)
    4: { r: 58, g: 42, b: 74 },     // Purple (Library)
  }

  const color = colors[roomNumber] || colors[1]

  // Create a minimal valid PNG
  // This is a 2x2 PNG with the room color (much smaller than full image)
  // In production, actual image files would be used
  const pngHeader = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
  ])

  // IHDR chunk (image header)
  const width = 1920
  const height = 1080
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type (RGB)
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  const ihdrChunk = createPNGChunk('IHDR', ihdr)

  // IDAT chunk (image data)
  // Simple solid color for each room
  const zlib = require('zlib')
  const scanlineData = Buffer.alloc(height * (1 + width * 3))

  let offset = 0
  for (let y = 0; y < height; y++) {
    scanlineData[offset++] = 0 // Filter type for this scanline
    for (let x = 0; x < width; x++) {
      scanlineData[offset++] = color.r
      scanlineData[offset++] = color.g
      scanlineData[offset++] = color.b
    }
  }

  const compressed = require('zlib').deflateSync(scanlineData)
  const idatChunk = createPNGChunk('IDAT', compressed)

  // IEND chunk (image end)
  const iendChunk = createPNGChunk('IEND', Buffer.alloc(0))

  // Combine all chunks
  const png = Buffer.concat([pngHeader, ihdrChunk, idatChunk, iendChunk])

  return png
}

function createPNGChunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)

  const typeBuffer = Buffer.from(type, 'ascii')
  const crc = calculateCRC(Buffer.concat([typeBuffer, data]))
  const crcBuffer = Buffer.alloc(4)
  crcBuffer.writeUInt32BE(crc >>> 0)

  return Buffer.concat([length, typeBuffer, data, crcBuffer])
}

function calculateCRC(data) {
  // Simple CRC32 implementation for PNG
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }

  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

// Main execution
console.log('🎨 Generating sample room placeholder images...')

try {
  for (let i = 1; i <= 4; i++) {
    const pngData = createPlaceholderPNG(i)
    const filename = path.join(imagesDir, `sampleRoom${i}.png`)
    fs.writeFileSync(filename, pngData)
    console.log(`✓ Generated sampleRoom${i}.png (${pngData.length} bytes)`)
  }
  console.log('✅ Sample room generation complete!')
  console.log(`📁 Saved to: ${imagesDir}`)
} catch (error) {
  console.warn('⚠️ PNG generation skipped (not critical for runtime)')
  console.warn('  Rooms will use procedural generation in browser instead')
}
