/**
 * GameOver - Game over screen (player loss)
 */

'use client'

import type { GameStats } from '@/game/types'
import { formatDuration } from '@/utils/formatDuration'

interface GameOverProps {
  onRestart: () => void
  stats: GameStats
}

export default function GameOver({ onRestart, stats }: GameOverProps) {
  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-red-900 via-black to-red-950 overflow-hidden relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-20 w-96 h-96 bg-red-500 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-orange-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Content */}
      <div className="text-center relative z-10 px-6">
        {/* Game Over Animation */}
        <div className="mb-8">
          <div className="text-8xl mb-4">💀</div>
          <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-400 mb-2 drop-shadow-lg">
            Game Over
          </h1>
        </div>

        {/* Message */}
        <p className="text-2xl text-gray-200 mb-8 max-w-lg">
          The ghosts got the best of you...
        </p>

        {/* Death Stats Box */}
        <div className="mb-12 p-8 bg-black/40 border-2 border-red-500/50 rounded-lg backdrop-blur-sm max-w-md mx-auto">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-3xl mb-2">👻</div>
              <div className="text-xs text-gray-400">Ghosts Remaining</div>
              <div className="text-2xl font-bold text-red-400">{stats.ghostsRemaining}</div>
            </div>
            <div>
              <div className="text-3xl mb-2">⏱️</div>
              <div className="text-xs text-gray-400">Time Survived</div>
              <div className="text-2xl font-bold text-cyan-400">{formatDuration(stats.timeSurvived)}</div>
            </div>
            <div>
              <div className="text-3xl mb-2">🏚️</div>
              <div className="text-xs text-gray-400">Room Reached</div>
              <div className="text-2xl font-bold text-yellow-400">{stats.currentRoom} / {stats.totalRooms}</div>
            </div>
          </div>
        </div>

        {/* Killed Count */}
        <div className="mb-12 text-lg text-gray-300">
          <span className="text-orange-400 font-bold">
            {stats.totalGhostsKilled} {stats.totalGhostsKilled === 1 ? 'ghost' : 'ghosts'}
          </span>{' '}
          defeated before the end
        </div>

        {/* Action Buttons */}
        <div className="space-y-4 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onRestart}
            className="px-8 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-bold rounded-lg transition transform hover:scale-105"
          >
            <span className="inline-block mr-2">🔄</span>
            Try Again
          </button>

          <button
            onClick={onRestart}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-bold rounded-lg transition transform hover:scale-105"
          >
            <span className="inline-block mr-2">📸</span>
            Change Photos
          </button>
        </div>
      </div>
    </div>
  )
}
