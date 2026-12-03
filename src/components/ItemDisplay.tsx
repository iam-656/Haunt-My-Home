/**
 * ItemDisplay - First-person hand overlay showing held item
 * Displays weapon or prop in bottom-right corner with animations
 */

'use client'

import { useEffect, useState } from 'react'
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

  // Apply idle sway animation
  useEffect(() => {
    const startTime = Date.now()
    let animationFrame: number

    const updateSway = () => {
      const elapsed = (Date.now() - startTime) % 4000 // 4 second cycle
      const progress = elapsed / 4000

      // Sine wave for smooth sway
      const swayX = Math.sin(progress * Math.PI * 2) * 10
      const swayY = Math.cos(progress * Math.PI * 2) * 5

      setSwayOffset({ x: swayX, y: swayY })
      animationFrame = requestAnimationFrame(updateSway)
    }

    updateSway()
    return () => cancelAnimationFrame(animationFrame)
  }, [])

  // Handle grab animation
  useEffect(() => {
    if (isGrabbing) {
      setAnimationPhase('grab')
      const timer = setTimeout(() => setAnimationPhase('idle'), 300)
      return () => clearTimeout(timer)
    }
  }, [isGrabbing])

  // Handle attack animation
  useEffect(() => {
    if (isAttacking) {
      setAnimationPhase('attack')
      const timer = setTimeout(() => setAnimationPhase('idle'), 400)
      return () => clearTimeout(timer)
    }
  }, [isAttacking])

  if (!heldItem) {
    return null
  }

  const isWeapon = heldItem.type === 'knife' || heldItem.type === 'stick'
  const weaponStats = isWeapon ? WEAPONS[heldItem.type as keyof typeof WEAPONS] : null

  // Determine animation transform
  let transform = `translate(${swayOffset.x}px, ${swayOffset.y}px)`

  if (animationPhase === 'grab') {
    transform = `scale(1.1) translate(${swayOffset.x}px, ${swayOffset.y}px)`
  } else if (animationPhase === 'attack') {
    transform = `rotate(15deg) translate(50px, -30px)`
  }

  return (
    <div className="fixed bottom-8 right-8 w-48 h-48 pointer-events-none z-40">
      {/* Item Container */}
      <div
        className="w-full h-full bg-gradient-to-br from-gray-800/40 to-black/40 backdrop-blur-sm border border-gray-600/30 rounded-lg flex flex-col items-center justify-center transition-transform duration-200"
        style={{ transform }}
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

      {/* Grab pulse effect */}
      {animationPhase === 'grab' && (
        <div className="absolute inset-0 rounded-lg border-2 border-green-400 animate-pulse" />
      )}

      {/* Attack flash effect */}
      {animationPhase === 'attack' && (
        <div className="absolute inset-0 rounded-lg bg-yellow-400/20 animate-pulse" />
      )}
    </div>
  )
}
