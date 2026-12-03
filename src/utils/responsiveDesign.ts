/**
 * Responsive Design & Layout Manager
 * Handles canvas scaling, HUD sizing, touch input for multiple screen sizes
 * Tests: 1920x1080 (desktop), 1366x768 (laptop), 800x600 (small), mobile
 */

export interface ViewportSize {
  width: number
  height: number
  scale: number
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  screenDensity: number
}

export interface ResponsiveConfig {
  canvasWidth: number
  canvasHeight: number
  hudFontSize: number
  hudPadding: number
  itemDisplaySize: number
  hudButtonSize: number
}

/**
 * Get current viewport size and device type
 */
export function getViewportSize(): ViewportSize {
  // Next.js renders client components on the server too, where `window` is undefined.
  // Fall back to the 1920x1080 baseline so server render does not throw.
  if (typeof window === 'undefined') {
    return {
      width: 1920,
      height: 1080,
      scale: 1,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      screenDensity: 1,
    }
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const screenDensity = window.devicePixelRatio || 1

  // Device detection
  const isMobile = width < 768
  const isTablet = width >= 768 && width < 1366
  const isDesktop = width >= 1366

  // Calculate scale factor (maintain 1920x1080 as baseline)
  const scale = Math.min(width / 1920, height / 1080)

  return {
    width,
    height,
    scale,
    isMobile,
    isTablet,
    isDesktop,
    screenDensity,
  }
}

/**
 * Get responsive configuration based on viewport size
 * Scales HUD elements, font sizes, button hit areas for different screens
 */
export function getResponsiveConfig(viewport: ViewportSize): ResponsiveConfig {
  const { width, isMobile, isTablet } = viewport

  if (isMobile) {
    // Mobile: scale down significantly, increase touch targets
    return {
      canvasWidth: 800,
      canvasHeight: 600,
      hudFontSize: 14,
      hudPadding: 8,
      itemDisplaySize: 120,
      hudButtonSize: 50,
    }
  }

  if (isTablet) {
    // Tablet: medium scaling
    return {
      canvasWidth: 1024,
      canvasHeight: 768,
      hudFontSize: 16,
      hudPadding: 12,
      itemDisplaySize: 140,
      hudButtonSize: 48,
    }
  }

  // Desktop: full resolution
  return {
    canvasWidth: 1920,
    canvasHeight: 1080,
    hudFontSize: 20,
    hudPadding: 15,
    itemDisplaySize: 200,
    hudButtonSize: 44,
  }
}

/**
 * Calculate optimal canvas size to fit viewport while maintaining aspect ratio
 */
export function calculateOptimalCanvasSize(
  viewport: ViewportSize,
  baseWidth: number = 1920,
  baseHeight: number = 1080
): { width: number; height: number; scale: number } {
  const aspectRatio = baseWidth / baseHeight
  let width = viewport.width
  let height = Math.round(width / aspectRatio)

  // If height exceeds viewport, scale down
  if (height > viewport.height) {
    height = viewport.height
    width = Math.round(height * aspectRatio)
  }

  const scale = width / baseWidth

  return { width, height, scale }
}

/**
 * Scale touch input coordinates from viewport to canvas coordinates
 * Accounts for canvas scaling and positioning
 */
export function scaleMouseCoordinates(
  event: MouseEvent | TouchEvent,
  canvas: HTMLCanvasElement,
  canvasScale: number
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect()

  let clientX: number
  let clientY: number

  if (event instanceof TouchEvent && event.touches.length > 0) {
    clientX = event.touches[0].clientX
    clientY = event.touches[0].clientY
  } else if (event instanceof MouseEvent) {
    clientX = event.clientX
    clientY = event.clientY
  } else {
    return { x: 0, y: 0 }
  }

  // Calculate position relative to canvas
  const x = (clientX - rect.left) / canvasScale
  const y = (clientY - rect.top) / canvasScale

  // Clamp to canvas bounds
  return {
    x: Math.max(0, Math.min(x, canvas.width)),
    y: Math.max(0, Math.min(y, canvas.height)),
  }
}

/**
 * Calculate touch target hit area (larger on mobile for accessibility)
 */
export function getTouchHitArea(isMobile: boolean): number {
  return isMobile ? 60 : 40 // pixels
}

/**
 * Check if element is readable on screen (contrast, size)
 * Returns accessibility issues if any
 */
export function checkTextReadability(
  viewport: ViewportSize,
  fontSize: number,
  contrastRatio: number
): string[] {
  const issues: string[] = []

  // Minimum font size for readability
  const minimumFontSize = viewport.isMobile ? 12 : 16
  if (fontSize < minimumFontSize) {
    issues.push(`Font size ${fontSize}px too small (min: ${minimumFontSize}px)`)
  }

  // WCAG AA requires 4.5:1 for normal text, 3:1 for large text
  const minContrast = fontSize >= 18 ? 3 : 4.5
  if (contrastRatio < minContrast) {
    issues.push(`Contrast ratio ${contrastRatio.toFixed(1)}:1 below WCAG AA (min: ${minContrast}:1)`)
  }

  return issues
}

/**
 * Generate responsive CSS for canvas container
 */
export function getResponsiveCanvasCss(viewport: ViewportSize): React.CSSProperties {
  const { width, height } = calculateOptimalCanvasSize(viewport)
  const scale = width / 1920

  return {
    width: '100%',
    maxWidth: `${width}px`,
    aspectRatio: '16 / 9',
    margin: '0 auto',
    display: 'block',
    transform: `scale(${scale})`,
    transformOrigin: 'center top',
  }
}

/**
 * Handle window resize and update canvas size
 * Debounced to avoid excessive recalculations
 */
export function createResizeHandler(
  callback: (viewport: ViewportSize) => void,
  debounceMs: number = 200
): () => void {
  let timeoutId: NodeJS.Timeout | null = null

  return () => {
    if (timeoutId) clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      callback(getViewportSize())
    }, debounceMs)
  }
}

/**
 * Calculate HUD element positioning based on viewport
 */
export function calculateHudPositions(viewport: ViewportSize, config: ResponsiveConfig) {
  const { canvasWidth, canvasHeight, hudPadding } = config

  return {
    // Health bar (top-left)
    healthX: hudPadding,
    healthY: hudPadding,
    healthWidth: Math.min(150, canvasWidth * 0.1),

    // Ghost count (top-center)
    ghostCountX: canvasWidth / 2,
    ghostCountY: hudPadding,

    // Room indicator (top-right)
    roomIndicatorX: canvasWidth - hudPadding,
    roomIndicatorY: hudPadding,

    // Item display (bottom-right)
    itemDisplayX: canvasWidth - config.itemDisplaySize - hudPadding,
    itemDisplayY: canvasHeight - config.itemDisplaySize - hudPadding,

    // Button row (bottom-center for mobile)
    buttonRowX: canvasWidth / 2,
    buttonRowY: canvasHeight - hudPadding - config.hudButtonSize,
  }
}

/**
 * Detect if screen supports touch input
 */
export function isTouchDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    (navigator.maxTouchPoints > 0 || (navigator as any).msMaxTouchPoints > 0)
  )
}

/**
 * Calculate button hit area accounting for mobile touch targets
 * Makes buttons larger and more accessible on mobile
 */
export function calculateButtonHitArea(
  baseSize: number,
  viewport: ViewportSize
): number {
  if (viewport.isMobile) {
    // Ensure minimum 48x48px hit area on mobile (iOS/Android guideline)
    return Math.max(48, baseSize)
  }
  return Math.max(44, baseSize) // Desktop minimum 44x44px (Fitts's law)
}

/**
 * Validate responsive design against WCAG and accessibility standards
 */
export function validateResponsiveDesign(
  viewport: ViewportSize,
  config: ResponsiveConfig
): {
  isValid: boolean
  issues: string[]
  warnings: string[]
} {
  const issues: string[] = []
  const warnings: string[] = []

  // Check font sizes
  if (config.hudFontSize < 12) {
    issues.push('HUD font size below 12px minimum')
  }

  // Check button sizes (WCAG requires 44x44px minimum)
  if (config.hudButtonSize < 44 && !viewport.isMobile) {
    warnings.push('Button size below recommended 44x44px')
  }

  if (viewport.isMobile && config.hudButtonSize < 48) {
    issues.push('Mobile button size below 48x48px minimum')
  }

  // Check canvas dimensions
  if (config.canvasWidth < 320) {
    issues.push('Canvas width below 320px minimum')
  }

  if (config.canvasHeight < 240) {
    issues.push('Canvas height below 240px minimum')
  }

  return {
    isValid: issues.length === 0,
    issues,
    warnings,
  }
}
