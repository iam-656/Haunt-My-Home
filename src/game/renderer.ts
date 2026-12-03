/**
 * Canvas Renderer
 * Handles all rendering: room, ghosts, items, effects
 */

import { Game, Ghost } from './types'

export class Renderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Failed to get 2D context')
    this.ctx = ctx
  }

  public render(game: Game): void {
    const ctx = this.ctx

    // Clear canvas
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    const currentRoom = game.rooms[game.currentRoomIndex]
    if (!currentRoom) return

    // Draw room background
    this.renderRoom(currentRoom)

    // Draw ghosts
    currentRoom.ghosts.forEach((ghost) => this.renderGhost(ghost))

    // Draw items
    currentRoom.items.forEach((item) => this.renderItem(item))

    // Draw effects (placeholder)
    this.renderHUD(game)
  }

  private renderRoom(room: any): void {
    const ctx = this.ctx
    // Placeholder: solid color background
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Vignette effect
    const gradient = ctx.createRadialGradient(
      this.canvas.width / 2,
      this.canvas.height / 2,
      this.canvas.width * 0.3,
      this.canvas.width / 2,
      this.canvas.height / 2,
      this.canvas.width * 1.0
    )
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, 'rgba(0,0,0,0.6)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
  }

  private renderGhost(ghost: Ghost): void {
    const ctx = this.ctx
    const { x, y } = ghost.position

    // Draw ghost as blurred circle
    ctx.save()
    ctx.globalAlpha = 0.6
    ctx.fillStyle = '#e0e0ff'
    ctx.beginPath()
    ctx.arc(x, y, 60, 0, Math.PI * 2)
    ctx.fill()

    // Eyes
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.arc(x - 15, y - 10, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x + 15, y - 10, 8, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private renderItem(item: any): void {
    const ctx = this.ctx
    // Placeholder: render items as small boxes
    ctx.fillStyle = '#ffff00'
    ctx.fillRect(item.position.x - 10, item.position.y - 10, 20, 20)
  }

  private renderHUD(game: Game): void {
    // HUD will be rendered as React overlay
    // This is placeholder for in-canvas HUD elements if needed
  }

  public resize(width: number, height: number): void {
    this.canvas.width = width
    this.canvas.height = height
  }
}
