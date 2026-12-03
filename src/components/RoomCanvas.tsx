/**
 * RoomCanvas - Main Canvas renderer for game
 * Handles rendering of room, ghosts, items, and effects
 */

'use client'

import { forwardRef, useEffect, useRef } from 'react'

interface RoomCanvasProps {
  onGameOver: () => void
  onVictory: () => void
}

const RoomCanvas = forwardRef<HTMLCanvasElement, RoomCanvasProps>(
  ({ onGameOver, onVictory }, ref) => {
    const internalRef = useRef<HTMLCanvasElement>(null)
    const canvasRef = (ref as React.MutableRefObject<HTMLCanvasElement>) || internalRef

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Set canvas size
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight

      // Render placeholder
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = '#fff'
      ctx.font = '20px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('Canvas Ready - Engine to be implemented', canvas.width / 2, canvas.height / 2)

      const handleResize = () => {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
      }

      window.addEventListener('resize', handleResize)
      return () => window.removeEventListener('resize', handleResize)
    }, [canvasRef])

    return (
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full"
      />
    )
  }
)

RoomCanvas.displayName = 'RoomCanvas'
export default RoomCanvas
