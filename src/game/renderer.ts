/**
 * Canvas Renderer - Complete rendering pipeline
 * Handles: room image rendering, ghost rendering, items, visual effects, HUD, hand overlay
 * Implements all SPEC.md 8.1 procedural ghost rendering and visual effects
 */

import { Game, Ghost, Item, Room, ItemType } from './types'
import { VISUAL_EFFECTS, GAME_CONFIG, COLLISION } from '@/utils/constants'

interface VisualState {
  damageFlashAlpha: number
  screenShakeOffsetX: number
  screenShakeOffsetY: number
  ghostFlickerPhase: number
}

export class Renderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private cachedRoomImage: HTMLCanvasElement | null = null
  private cachedRoomImageData: ImageData | string | null = null
  private imageDataCanvases = new WeakMap<ImageData, HTMLCanvasElement>()
  // Pre-rendered blurred ghost sprite (ctx.filter per frame is very expensive)
  private ghostSprite: HTMLCanvasElement | null = null
  // Room photo + vignette composited once per room, blitted each frame
  private backgroundCanvas: HTMLCanvasElement | null = null
  private backgroundRoom: Room | null = null
  private visualState: VisualState = {
    damageFlashAlpha: 0,
    screenShakeOffsetX: 0,
    screenShakeOffsetY: 0,
    ghostFlickerPhase: 0,
  }
  private heldItemLastAttackTime: number = 0
  private heldItemAttacking: boolean = false

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) throw new Error('Failed to get 2D context')
    this.ctx = ctx

    // Enable image smoothing for better quality
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
  }

  /**
   * Initialize renderer with canvas dimensions
   */
  public initialize(canvas: HTMLCanvasElement): void {
    this.canvas = canvas
    this.canvas.width = GAME_CONFIG.canvasWidth
    this.canvas.height = GAME_CONFIG.canvasHeight
  }

  /**
   * Main render loop - called every frame
   */
  public render(game: Game, deltaTime: number): void {
    const ctx = this.ctx

    // Update visual effect states
    this.updateVisualState(deltaTime)

    // Save context state for screen shake
    ctx.save()
    ctx.translate(this.visualState.screenShakeOffsetX, this.visualState.screenShakeOffsetY)

    const currentRoom = game.rooms[game.currentRoomIndex]
    if (!currentRoom) {
      // Nothing to draw: clear to black
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
      ctx.restore()
      return
    }

    // The room background is opaque and covers the full canvas, so no clear is needed

    // Draw order: Background → Ghosts → Items → Effects → HUD
    ctx.drawImage(this.getRoomBackground(currentRoom), 0, 0)
    this.renderRoomHauntingEffects()
    this.renderGhosts(currentRoom.ghosts, game.time)
    this.renderItems(currentRoom.items, currentRoom)
    this.renderVisualEffects()

    ctx.restore()

    // HUD text is drawn by the React GameHUD overlay, not on the canvas

    // Render first-person hand overlay
    this.renderHandOverlay(game, deltaTime)
  }

  /**
   * Update internal visual effect states each frame
   */
  private updateVisualState(deltaTime: number): void {
    // Fade out damage flash
    if (this.visualState.damageFlashAlpha > 0) {
      this.visualState.damageFlashAlpha = Math.max(
        0,
        this.visualState.damageFlashAlpha - (deltaTime / VISUAL_EFFECTS.damageFlashDuration)
      )
    }

    // Decay screen shake
    if (this.visualState.screenShakeOffsetX !== 0 || this.visualState.screenShakeOffsetY !== 0) {
      this.visualState.screenShakeOffsetX *= 0.9
      this.visualState.screenShakeOffsetY *= 0.9

      if (Math.abs(this.visualState.screenShakeOffsetX) < 0.5) {
        this.visualState.screenShakeOffsetX = 0
      }
      if (Math.abs(this.visualState.screenShakeOffsetY) < 0.5) {
        this.visualState.screenShakeOffsetY = 0
      }
    }

    // Ghost flicker phase for animation
    this.visualState.ghostFlickerPhase += 0.016 // ~60fps increment
  }

  /**
   * Render room background image with caching
   */
  private renderRoomImage(room: Room, ctx: CanvasRenderingContext2D): void {

    // If room has custom image data, use it; otherwise generate placeholder
    if (room.imageData) {
      if (typeof room.imageData === 'string') {
        // Image URL/path - load and cache
        this.renderImageFromSource(room.imageData, ctx)
      } else {
        // ImageData - convert once to an offscreen canvas, then draw it scaled to the canvas
        let source = this.imageDataCanvases.get(room.imageData)
        if (!source) {
          source = document.createElement('canvas')
          source.width = room.imageData.width
          source.height = room.imageData.height
          source.getContext('2d')?.putImageData(room.imageData, 0, 0)
          this.imageDataCanvases.set(room.imageData, source)
        }
        ctx.drawImage(source, 0, 0, this.canvas.width, this.canvas.height)
      }
    } else {
      // Fallback: solid dark background
      ctx.fillStyle = '#1a1a2e'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
  }

  /**
   * Render image from URL/path with fallback
   */
  private renderImageFromSource(source: string, ctx: CanvasRenderingContext2D): void {

    // For now, use placeholder. In production, would load/cache image asset
    if (!this.cachedRoomImage) {
      ctx.fillStyle = '#1a1a2e'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    } else {
      ctx.drawImage(this.cachedRoomImage, 0, 0, this.canvas.width, this.canvas.height)
    }
  }

  /**
   * Apply haunting effects to room: vignette, fog, color shift
   */
  private renderRoomHauntingEffects(): void {
    const ctx = this.ctx

    // Vignette is baked into the cached room background (see getRoomBackground)
    // Subtle fog overlay (animated)
    // 2. Subtle fog overlay (animated)
    const fogOpacity = VISUAL_EFFECTS.roomHauntingEffects.fogOverlayOpacity * (0.8 + 0.2 * Math.sin(this.visualState.ghostFlickerPhase * 0.5))
    ctx.fillStyle = `rgba(255, 255, 255, ${fogOpacity})`
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
  }

  /**
   * Render all ghosts. The blurred body and glow are pre-rendered once into a sprite,
   * then each ghost draws that sprite with its own alpha and flicker scale.
   */
  private renderGhosts(ghosts: Ghost[], gameTime: number): void {
    const ctx = this.ctx
    const sprite = this.getGhostSprite()
    const baseRadius = VISUAL_EFFECTS.ghost.minRadius

    ghosts.forEach((ghost) => {
      if (ghost.health <= 0) return // Skip dead ghosts

      const { x, y } = ghost.position

      // Calculate flicker opacity (0.5-1 Hz animation)
      const flickerPhase = (gameTime / 1000) * VISUAL_EFFECTS.ghost.flickerHz
      const baseOpacity = (VISUAL_EFFECTS.ghost.opacity.min + VISUAL_EFFECTS.ghost.opacity.max) / 2
      const flickerAmount = (VISUAL_EFFECTS.ghost.opacity.max - VISUAL_EFFECTS.ghost.opacity.min) / 2
      const flickerOpacity = baseOpacity + flickerAmount * Math.sin(flickerPhase * Math.PI * 2)

      // Flicker intensity increases when attacking
      let opacity = flickerOpacity
      if (ghost.aiState === 'attacking') {
        opacity = VISUAL_EFFECTS.ghost.opacity.min + (1 - flickerOpacity) * (VISUAL_EFFECTS.ghost.opacity.max - VISUAL_EFFECTS.ghost.opacity.min)
      }

      const radius = baseRadius + Math.sin(flickerPhase * Math.PI * 2) * 5
      const scale = radius / baseRadius
      const size = sprite.width * scale

      ctx.save()
      ctx.globalAlpha = opacity
      ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size)

      // Eyes for personality (small dark circles)
      ctx.globalAlpha = opacity * 0.5
      ctx.fillStyle = '#1a1a2e'
      const eyeOffsetX = radius * 0.3
      const eyeOffsetY = -radius * 0.3
      const eyeRadius = 8
      ctx.beginPath()
      ctx.arc(x - eyeOffsetX, y + eyeOffsetY, eyeRadius, 0, Math.PI * 2)
      ctx.arc(x + eyeOffsetX, y + eyeOffsetY, eyeRadius, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
  }

  /**
   * Pre-render one ghost at base radius: blurred body, glow and drop shadow.
   * Drawn once, reused for every ghost and every frame.
   */
  private getGhostSprite(): HTMLCanvasElement {
    if (this.ghostSprite) return this.ghostSprite

    const baseRadius = VISUAL_EFFECTS.ghost.minRadius
    const blur = VISUAL_EFFECTS.ghost.blurFilter
    // Room for the glow (1.3x radius) plus blur and drop-shadow spread
    const pad = Math.ceil(blur * 3 + 10)
    const size = Math.ceil(baseRadius * 1.3 * 2 + pad * 2)
    const center = size / 2

    const sprite = document.createElement('canvas')
    sprite.width = size
    sprite.height = size
    this.ghostSprite = sprite

    const sctx = sprite.getContext('2d')
    if (!sctx) return sprite

    sctx.filter = `blur(${blur}px) drop-shadow(0 0 10px rgba(255, 255, 255, 0.6))`
    sctx.fillStyle = '#e0e0ff'
    sctx.beginPath()
    sctx.arc(center, center, baseRadius, 0, Math.PI * 2)
    sctx.fill()

    sctx.globalAlpha = 0.3
    sctx.fillStyle = '#ffffff'
    sctx.beginPath()
    sctx.arc(center, center, baseRadius * 1.3, 0, Math.PI * 2)
    sctx.fill()

    sctx.filter = 'none'
    return sprite
  }

  /**
   * Room photo with vignette, composited once per room (rebuilt on room or resize change).
   */
  private getRoomBackground(room: Room): HTMLCanvasElement {
    const width = this.canvas.width
    const height = this.canvas.height
    const cached = this.backgroundCanvas
    if (cached && this.backgroundRoom === room && cached.width === width && cached.height === height) {
      return cached
    }

    const background = document.createElement('canvas')
    background.width = width
    background.height = height
    this.backgroundCanvas = background
    this.backgroundRoom = room

    const bctx = background.getContext('2d')
    if (!bctx) return background

    this.renderRoomImage(room, bctx)

    // Vignette (darkened edges)
    const vignetteGradient = bctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.3,
      width / 2,
      height / 2,
      Math.max(width, height) * 1.0
    )
    vignetteGradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
    vignetteGradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.2)')
    vignetteGradient.addColorStop(1, `rgba(0, 0, 0, ${VISUAL_EFFECTS.roomHauntingEffects.vignetteDarkness})`)
    bctx.fillStyle = vignetteGradient
    bctx.fillRect(0, 0, width, height)

    return background
  }

  /**
   * Render items (weapons, props) with hover glow
   */
  private renderItems(items: Item[], room: Room): void {
    const ctx = this.ctx

    items.forEach((item) => {
      const { x, y } = item.position

      ctx.save()

      // Draw item based on type
      if (item.type === 'knife') {
        this.renderWeaponSprite(x, y, 'knife', item.grabbed, ctx)
      } else if (item.type === 'stick') {
        this.renderWeaponSprite(x, y, 'stick', item.grabbed, ctx)
      } else if (item.type === 'prop') {
        this.renderPropSprite(x, y, item.grabbed, ctx)
      }

      // Add hover glow on grabbed items
      if (item.grabbed) {
        ctx.globalAlpha = 0.6
        ctx.fillStyle = '#ffff88'
        ctx.beginPath()
        ctx.arc(x, y, 25, 0, Math.PI * 2)
        ctx.fill()

        // Draw glow
        ctx.globalAlpha = 0.3
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(x, y, 35, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    })
  }

  /**
   * Render weapon sprite (knife or stick)
   */
  private renderWeaponSprite(x: number, y: number, type: ItemType, grabbed: boolean, ctx: CanvasRenderingContext2D): void {
    ctx.save()
    ctx.translate(x, y)

    if (type === 'knife') {
      // Draw knife: thin blade
      ctx.fillStyle = '#c0c0c0'
      ctx.fillRect(-5, -20, 10, 40)
      ctx.fillStyle = '#8b7355'
      ctx.fillRect(-6, 15, 12, 10) // Handle
    } else if (type === 'stick') {
      // Draw stick: longer, wooden
      ctx.fillStyle = '#8b7355'
      ctx.fillRect(-4, -25, 8, 50)
      ctx.strokeStyle = '#654321'
      ctx.lineWidth = 2
      ctx.strokeRect(-4, -25, 8, 50)
    }

    ctx.restore()
  }

  /**
   * Render cosmetic prop sprite
   */
  private renderPropSprite(x: number, y: number, grabbed: boolean, ctx: CanvasRenderingContext2D): void {
    ctx.save()
    ctx.translate(x, y)

    // Generic prop: small glowing cube/object
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(-8, -8, 16, 16)
    ctx.strokeStyle = '#ff9999'
    ctx.lineWidth = 2
    ctx.strokeRect(-8, -8, 16, 16)

    ctx.restore()
  }

  /**
   * Render HUD elements (health, ghost count, room, instructions)
   */
  private renderHUD(game: Game): void {
    const ctx = this.ctx
    const fontSize = 20
    const padding = 15

    ctx.font = `bold ${fontSize}px Arial, sans-serif`
    ctx.textAlign = 'left'
    ctx.fillStyle = '#fff'

    // Health bar (top-left)
    const healthX = padding
    const healthY = padding
    const healthWidth = 150
    const healthHeight = 20

    // Background
    ctx.fillStyle = '#333'
    ctx.fillRect(healthX, healthY, healthWidth, healthHeight)

    // Health bar gradient
    const healthPercent = Math.max(0, game.stats.health / game.stats.maxHealth)
    const healthGradient = ctx.createLinearGradient(healthX, healthY, healthX + healthWidth, healthY)
    if (healthPercent > 0.5) {
      healthGradient.addColorStop(0, '#00ff00')
      healthGradient.addColorStop(1, '#ffff00')
    } else {
      healthGradient.addColorStop(0, '#ff6b6b')
      healthGradient.addColorStop(1, '#ff0000')
    }
    ctx.fillStyle = healthGradient
    ctx.fillRect(healthX, healthY, healthWidth * healthPercent, healthHeight)

    // Health border
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.strokeRect(healthX, healthY, healthWidth, healthHeight)

    // Health text
    ctx.fillStyle = '#fff'
    ctx.font = `${fontSize - 2}px Arial, sans-serif`
    ctx.fillText(`❤️ Health: ${game.stats.health}/${game.stats.maxHealth}`, healthX + 5, healthY + 15)

    // Ghost count (top-center)
    ctx.textAlign = 'center'
    ctx.font = `bold ${fontSize}px Arial, sans-serif`
    ctx.fillStyle = '#fff'
    ctx.fillText(`👻 Ghosts: ${game.stats.ghostsRemaining}`, this.canvas.width / 2, padding + fontSize)

    // Room indicator (top-right)
    ctx.textAlign = 'right'
    ctx.fillText(
      `🔑 Room ${game.stats.currentRoom} / ${game.stats.totalRooms}`,
      this.canvas.width - padding,
      padding + fontSize
    )

    // Instructions (second line, center)
    ctx.textAlign = 'center'
    ctx.font = `${fontSize - 4}px Arial, sans-serif`
    ctx.fillStyle = '#ccc'
    ctx.globalAlpha = 0.8
    ctx.fillText('Press E to grab | WASD to move | Click to attack', this.canvas.width / 2, padding + fontSize * 2.5)
    ctx.globalAlpha = 1.0
  }

  /**
   * Render first-person hand overlay (bottom-right corner)
   * Shows held weapon with animations
   */
  private renderHandOverlay(game: Game, deltaTime: number): void {
    const ctx = this.ctx
    const overlayX = this.canvas.width - 220
    const overlayY = this.canvas.height - 220
    const overlaySize = 200

    ctx.save()

    // Semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
    ctx.fillRect(overlayX, overlayY, overlaySize, overlaySize)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.lineWidth = 1
    ctx.strokeRect(overlayX, overlayY, overlaySize, overlaySize)

    // If holding a weapon, render it
    if (game.stats.heldItem) {
      const centerX = overlayX + overlaySize / 2
      const centerY = overlayY + overlaySize / 2

      ctx.translate(centerX, centerY)

      // Apply idle animation: gentle bob and sway
      const bobPhase = (game.time / 1000) * 2 // 2 Hz oscillation
      const bobY = Math.sin(bobPhase * Math.PI * 2) * 10
      const swayX = Math.cos(bobPhase * Math.PI * 2) * 5

      ctx.translate(swayX, bobY)

      // Draw held weapon scaled for first-person view
      const scale = 1.2
      ctx.scale(scale, scale)

      if (game.stats.heldItem.type === 'knife') {
        // Draw knife larger
        ctx.fillStyle = '#c0c0c0'
        ctx.fillRect(-8, -30, 16, 60)
        ctx.fillStyle = '#8b7355'
        ctx.fillRect(-10, 25, 20, 15) // Handle
      } else if (game.stats.heldItem.type === 'stick') {
        // Draw stick larger
        ctx.fillStyle = '#8b7355'
        ctx.fillRect(-6, -35, 12, 70)
        ctx.strokeStyle = '#654321'
        ctx.lineWidth = 2
        ctx.strokeRect(-6, -35, 12, 70)
      }

      ctx.restore()

      // Label
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(
        game.stats.heldItem.type.toUpperCase(),
        overlayX + overlaySize / 2,
        overlayY + overlaySize - 5
      )
    } else {
      // Show "No weapon" message
      ctx.fillStyle = '#999'
      ctx.font = 'bold 14px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('No weapon', overlayX + overlaySize / 2, overlayY + overlaySize / 2 - 10)
      ctx.font = '12px Arial'
      ctx.fillText('Grab one!', overlayX + overlaySize / 2, overlayY + overlaySize / 2 + 10)
    }

    ctx.restore()
  }

  /**
   * Trigger damage flash effect
   * Red overlay that fades out over damageFlashDuration
   */
  public triggerDamageFlash(): void {
    this.visualState.damageFlashAlpha = 1.0
  }

  /**
   * Trigger screen shake effect
   * Random offset applied to canvas for 100ms with exponential decay
   * Magnitude: 5-10px random in X and Y
   */
  public triggerScreenShake(intensity: number = 1.0): void {
    const magnitude = VISUAL_EFFECTS.screenShakeMagnitude * intensity
    // Random offset between -magnitude and +magnitude
    this.visualState.screenShakeOffsetX = (Math.random() - 0.5) * magnitude * 2
    this.visualState.screenShakeOffsetY = (Math.random() - 0.5) * magnitude * 2
  }

  /**
   * Trigger hitstop effect
   * Freezes ghost for 50ms on weapon hit for impact feel
   * Called from engine when ghost is hit
   */
  public triggerHitstop(durationMs: number = VISUAL_EFFECTS.hitstopDuration): void {
    // Hitstop is handled via ghost freeze in engine
    // This method reserved for future frame-skip implementation if needed
  }

  /**
   * Increase ghost flicker intensity during attack
   * Called from engine when ghost is attacking
   */
  public setGhostAttackFlicker(enabled: boolean): void {
    // Ghost flicker intensity is modified in renderGhosts based on aiState
    // This is automatic, but could be enhanced with intensity multiplier
  }

  /**
   * Render visual effects (damage flash, hitstop, screen shake handled in main render)
   */
  private renderVisualEffects(): void {
    const ctx = this.ctx

    // Damage flash: bright red overlay that fades
    // Fades from opaque to transparent over damageFlashDuration
    if (this.visualState.damageFlashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 50, 50, ${this.visualState.damageFlashAlpha * 0.4})`
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
  }

  /**
   * Trigger hand animation (swing/stab)
   */
  public triggerHandAttackAnimation(): void {
    this.heldItemLastAttackTime = Date.now()
    this.heldItemAttacking = true
  }

  /**
   * Resize canvas to fit window
   */
  public resize(width: number, height: number): void {
    this.canvas.width = width
    this.canvas.height = height
  }

  /**
   * Cache a room image for performance
   */
  public cacheRoomImage(roomNumber: number, imageCanvas: HTMLCanvasElement): void {
    this.cachedRoomImage = imageCanvas
  }
}
