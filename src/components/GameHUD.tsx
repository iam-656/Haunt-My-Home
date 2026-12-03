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
  const isCritical = stats.health < 10

  return (
    <div data-testid="game-hud" className="fixed top-0 left-0 right-0 z-50 p-4 pointer-events-none">
      {/* Main HUD Container */}
      <div className="max-w-6xl mx-auto bg-black/70 backdrop-blur-md border border-red-600/40 rounded-lg p-5 shadow-2xl">
        {/* Top Row: Health and Ghost Count */}
        <div className="flex justify-between items-start gap-8 mb-4">
          {/* Health Section */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">❤️</span>
              <div>
                <span className="text-xs text-gray-400">HEALTH</span>
                <div className={`text-lg font-bold ${
                  isCritical 
                    ? 'text-red-600 animate-pulse' 
                    : isLow 
                    ? 'text-orange-400' 
                    : 'text-green-400'
                }`}>
                  {Math.ceil(stats.health)} / {stats.maxHealth} HP
                </div>
              </div>
            </div>

            {/* Health Bar */}
            <div className="w-full h-4 bg-gray-900 border border-gray-600 rounded overflow-hidden">
              <div
                className={`h-full rounded transition-all duration-200 ${
                  isCritical
                    ? 'bg-red-600 shadow-lg shadow-red-600/50'
                    : isLow
                    ? 'bg-orange-500'
                    : 'bg-green-500'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, healthPercent))}%` }}
              />
            </div>
          </div>

          {/* Ghost Counter */}
          <div className="text-center">
            <span className="text-3xl">👻</span>
            <div className="text-xs text-gray-400 mt-1">GHOSTS</div>
            <div className="text-2xl font-bold text-red-400">{stats.ghostsRemaining}</div>
          </div>

          {/* Room Indicator */}
          <div className="text-center">
            <span className="text-3xl">🏚️</span>
            <div className="text-xs text-gray-400 mt-1">ROOM</div>
            <div className="text-2xl font-bold text-blue-400">
              {stats.currentRoom} / {stats.totalRooms}
            </div>
          </div>

          {/* Stats */}
          <div className="text-right">
            <div className="text-xs text-gray-400">KILLS</div>
            <div className="text-xl font-bold text-yellow-400">{stats.totalGhostsKilled}</div>
            <div className="text-xs text-gray-400 mt-2">TIME</div>
            <div className="text-sm font-bold text-cyan-400">
              {Math.floor(stats.timeSurvived / 1000)}s
            </div>
          </div>
        </div>

        {/* Instructions Row */}
        <div className="border-t border-gray-600/40 pt-3">
          <div className="text-xs text-gray-300 flex flex-wrap gap-6 justify-center">
            <div>
              <span className="text-red-400 font-bold">🖱️ Click</span>
              <span className="text-gray-400"> to attack</span>
            </div>
            <div>
              <span className="text-green-400 font-bold">E</span>
              <span className="text-gray-400"> to grab</span>
            </div>
            <div>
              <span className="text-blue-400 font-bold">WASD / Arrows</span>
              <span className="text-gray-400"> to move</span>
            </div>
            <div>
              <span className="text-purple-400 font-bold">◀ / ▶</span>
              <span className="text-gray-400"> change rooms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Warning Indicator */}
      {isCritical && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 animate-pulse">
          <div className="text-red-600 font-black text-lg drop-shadow-lg">
            ⚠️ CRITICAL HEALTH ⚠️
          </div>
        </div>
      )}
    </div>
  )
}
