/**
 * ItemDisplay - First-person hand overlay showing held item
 * Displays weapon or prop in bottom-right corner with animations
 * 
 * Animations:
 * - Idle sway: ±10px horizontal, ±5px vertical, 2.5-second period (sine wave)
 * - Grab feedback: scale 0.8→1.1→1.0 over 100ms
 * - Swing/stab: arc motion over 200-300ms, return to idle
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { Item, ItemType } from '@/game/types'
import { WEAPONS } from '@/utils/constants'

interface ItemDisplayProps {
  heldItem: Item | null
  isAttacking: boolean
  isGrabbing: boolean
}

export default function ItemDisplay({
  heldItem,
  isAttacking,
  isGrabbing,
}: ItemDisplayProps) {
  const [animationPhase, setAnimationPhase] = useState<'idle' | 'grab' | 'attack'>('idle')
  const [swayOffset, setSwayOffset] = useState({ x: 0, y: 0 })
  const [swayScale, setSwayScale] = useState(1.0)
  const [swayRotation, setSwayRotation] = useState(0)
  const animationStartRef = useRef<number>(0)

  // Apply smooth idle sway animation with sine/cosine waves
  useEffect(() => {
    const startTime = Date.now()
    let animationFrame: number

    const updateSway = () => {
      const elapsed = (Date.now() - startTime) / 1000 // Convert to seconds
      const period = 2.5 // 2.5 second cycle for smooth, natural sway

      // Sine wave for horizontal sway: ±10px
      const swayX = Math.sin((elapsed / period) * Math.PI * 2) * 10

      // Cosine wave for vertical sway: ±5px (offset by 90 degrees for natural motion)
      const swayY = Math.cos((elapsed / period) * Math.PI * 2) * 5

      // Subtle rotation (±2 degrees) for extra polish
      const rotation = Math.sin((elapsed / period) * Math.PI * 2) * 2

      setSwayOffset({ x: swayX, y: swayY })
      setSwayRotation(rotation)
      setSwayScale(1.0) // Base scale when idle

      animationFrame = requestAnimationFrame(updateSway)
    }

    updateSway()
    return () => cancelAnimationFrame(animationFrame)
  }, [])

  // Handle grab animation: quick scale pop 0.8 → 1.1 → 1.0 over 100ms
  useEffect(() => {
    if (isGrabbing) {
      setAnimationPhase('grab')
      animationStartRef.current = Date.now()

      const grabTimer = setInterval(() => {
        const elapsed = Date.now() - animationStartRef.current
        const duration = 100 // 100ms grab animation

        if (elapsed >= duration) {
          setSwayScale(1.0)
          setAnimationPhase('idle')
          clearInterval(grabTimer)
          return
        }

        // Easing: scale from 0.8 → 1.1 → 1.0 (pop effect)
        const progress = elapsed / duration
        let scale: number

        if (progress < 0.5) {
          // First half: 0.8 → 1.1
          scale = 0.8 + (1.1 - 0.8) * (progress * 2)
        } else {
          // Second half: 1.1 → 1.0
          scale = 1.1 - (1.1 - 1.0) * ((progress - 0.5) * 2)
        }

        setSwayScale(scale)
      }, 16) // Update every ~16ms for smooth 60fps

      return () => clearInterval(grabTimer)
    }
    return undefined
  }, [isGrabbing])

  // Handle attack animation: arc swing over 300ms
  useEffect(() => {
    if (isAttacking) {
      setAnimationPhase('attack')
      animationStartRef.current = Date.now()

      const weaponStats = heldItem?.type && WEAPONS[heldItem.type as keyof typeof WEAPONS]
      const duration = weaponStats?.animationDuration || 300 // Use weapon-specific duration

      const attackTimer = setInterval(() => {
        const elapsed = Date.now() - animationStartRef.current

        if (elapsed >= duration) {
          setSwayScale(1.0)
          setAnimationPhase('idle')
          clearInterval(attackTimer)
          return
        }

        // Easing: swing arc (rotate and translate)
        const progress = elapsed / duration
        // Use ease-in-out for smooth attack motion
        const easeProgress = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress

        // Arc motion: 45 degree swing
        const arcRotation = easeProgress * 45 - 22.5

        // Translate forward during swing for depth
        const translateY = easeProgress * 30

        setSwayRotation(arcRotation)
        setSwayOffset({ x: 0, y: translateY })
        setSwayScale(1.0)
      }, 16) // Update every ~16ms for smooth 60fps

      return () => clearInterval(attackTimer)
    }
    return undefined
  }, [isAttacking, heldItem])

  if (!heldItem) {
    return null
  }

  const isWeapon = heldItem.type === 'knife' || heldItem.type === 'stick'
  const weaponStats = isWeapon ? WEAPONS[heldItem.type as keyof typeof WEAPONS] : null

  // Determine animation transform with smooth transitions
  // Combines sway, scale, and rotation for fluid, natural motion
  const transform = `translate(${swayOffset.x}px, ${swayOffset.y}px) scale(${swayScale}) rotate(${swayRotation}deg)`

  return (
    <div data-testid="item-display" className="fixed bottom-8 right-8 w-48 h-48 pointer-events-none z-40">
      {/* Item Container with smooth animation */}
      <div
        className="w-full h-full bg-gradient-to-br from-gray-800/40 to-black/40 backdrop-blur-sm border border-gray-600/30 rounded-lg flex flex-col items-center justify-center"
        style={{
          transform,
          transition: animationPhase === 'idle' ? 'transform 0.05s ease-out' : 'none',
        }}
      >
        {/* Item Visual */}
        <div className="mb-4">
          {heldItem.type === 'knife' && (
            <div className="text-6xl filter drop-shadow-lg">🔪</div>
          )}
          {heldItem.type === 'stick' && (
            <div className="text-6xl filter drop-shadow-lg">🏏</div>
          )}
          {heldItem.type === 'prop' && (
            <div className="text-6xl filter drop-shadow-lg">📷</div>
          )}
        </div>

        {/* Item Name */}
        <div className="text-center">
          <h3 className="text-lg font-bold text-white capitalize">
            {heldItem.type}
          </h3>

          {/* Weapon Stats */}
          {weaponStats && (
            <div className="text-xs text-gray-300 mt-2 space-y-1">
              <div>Damage: <span className="text-red-400 font-bold">{weaponStats.damage} HP</span></div>
              <div>Range: <span className="text-blue-400 font-bold">{weaponStats.range}px</span></div>
              <div>Speed: <span className="text-green-400 font-bold">{Math.round(1000 / weaponStats.cooldown)}x/s</span></div>
            </div>
          )}
        </div>
      </div>

      {/* Grab pulse effect - bright green outline on grab */}
      {animationPhase === 'grab' && (
        <div
          className="absolute inset-0 rounded-lg border-2 border-green-400"
          style={{
            animation: 'pulse 0.1s ease-out',
            boxShadow: '0 0 15px rgba(74, 222, 128, 0.6)',
          }}
        />
      )}

      {/* Attack flash effect - yellow highlight on swing */}
      {animationPhase === 'attack' && (
        <div
          className="absolute inset-0 rounded-lg"
          style={{
            backgroundColor: 'rgba(255, 200, 0, 0.3)',
            animation: 'pulse 0.3s ease-out',
            boxShadow: '0 0 20px rgba(255, 200, 0, 0.5)',
          }}
        />
      )}

      {/* Smooth CSS animation for grab/attack pulses */}
      <style>{`
        @keyframes pulse {
          0% {
            opacity: 1;
            transform: scale(1);
          }
          100% {
            opacity: 0;
            transform: scale(1.2);
          }
        }
      `}</style>
    </div>
  )
}
