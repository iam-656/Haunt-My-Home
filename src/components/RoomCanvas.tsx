/**
 * RoomCanvas - Main Canvas renderer for game
 * Handles rendering of room, ghosts, items, and effects
 */

'use client'

import { forwardRef, useEffect, useRef } from 'react'

interface RoomCanvasProps {}

const RoomCanvas = forwardRef<HTMLCanvasElement, RoomCanvasProps>(
  (_, ref) => {
    const internalRef = useRef<HTMLCanvasElement>(null)
    const canvasRef = (ref as React.MutableRefObject<HTMLCanvasElement>) || internalRef

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Set canvas size to full viewport
      const resizeCanvas = () => {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
      }

      resizeCanvas()

      // Render placeholder while game engine initializes
      const renderPlaceholder = () => {
        // Black background
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        // Loading text
        ctx.fillStyle = '#fff'
        ctx.font = '24px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('Preparing haunted room...', canvas.width / 2, canvas.height / 2 - 20)

        ctx.font = '16px Arial'
        ctx.fillStyle = '#888'
        ctx.fillText('Canvas ready for game engine', canvas.width / 2, canvas.height / 2 + 20)
      }

      renderPlaceholder()

      const handleResize = () => {
        resizeCanvas()
        renderPlaceholder()
      }

      window.addEventListener('resize', handleResize)

      return () => window.removeEventListener('resize', handleResize)
    }, [canvasRef])

    return (
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full"
        style={{ cursor: 'crosshair' }}
      />
    )
  }
)

RoomCanvas.displayName = 'RoomCanvas'
export default RoomCanvas
