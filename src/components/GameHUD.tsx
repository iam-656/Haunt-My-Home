/**
 * GameHUD - Head-up display showing game stats
 * Health, ghost count, room number, instructions
 */

'use client'

import { Game } from '@/game/types'

interface GameHUDProps {
  gameInstance: Game | null
}

export default function GameHUD({ gameInstance }: GameHUDProps) {
  if (!gameInstance) return null

  const { stats } = gameInstance
  const healthPercent = (stats.health / stats.maxHealth) * 100
  const isLow = stats.health < 30

  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4">
      <div className="bg-black/80 backdrop-blur border border-red-600/50 rounded-lg p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-4">
            <div className="text-white">
              <span className="text-sm text-gray-400">Health:</span>
              <span className={`ml-2 font-bold ${isLow ? 'text-red-600 animate-pulse' : 'text-green-400'}`}>
                {stats.health} / {stats.maxHealth}
              </span>
            </div>

            <div className="w-48 h-6 bg-gray-900 border border-gray-600 rounded">
              <div
                className={`h-full rounded transition-all ${
                  isLow ? 'bg-red-600' : 'bg-green-500'
                }`}
                style={{ width: `${healthPercent}%` }}
              />
            </div>
          </div>

          <div className="text-right text-white">
            <div>
              <span className="text-sm text-gray-400">Ghosts:</span>
              <span className="ml-2 font-bold text-red-400">{stats.ghostsRemaining}</span>
            </div>
            <div>
              <span className="text-sm text-gray-400">Room:</span>
              <span className="ml-2 font-bold text-blue-400">
                {stats.currentRoom} / {stats.totalRooms}
              </span>
            </div>
          </div>
        </div>

        <div className="text-xs text-gray-400 text-center">
          🖱️ Click to attack • E to grab • Arrow keys or WASD to move
        </div>
      </div>
    </div>
  )
}
