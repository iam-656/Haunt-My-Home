/**
 * VictoryScreen - Victory screen (player win)
 */

'use client'

import type { GameStats } from '@/game/types'
import { formatDuration } from '@/utils/formatDuration'

interface VictoryScreenProps {
  onRestart: () => void
  stats: GameStats
}

export default function VictoryScreen({ onRestart, stats }: VictoryScreenProps) {
  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-purple-900 via-black to-purple-950 overflow-hidden relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Content */}
      <div className="text-center relative z-10 px-6">
        {/* Victory Animation */}
        <div className="mb-8">
          <div className="text-8xl mb-4 animate-bounce">✨</div>
          <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-2 drop-shadow-lg">
            You Survived!
          </h1>
        </div>

        {/* Message */}
        <p className="text-2xl text-gray-200 mb-8 max-w-lg">
          All ghosts eliminated. The house is yours again.
        </p>

        {/* Victory Stats Box */}
        <div className="mb-12 p-8 bg-black/40 border-2 border-purple-500/50 rounded-lg backdrop-blur-sm max-w-md mx-auto">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-3xl mb-2">👻</div>
              <div className="text-xs text-gray-400">Ghosts Defeated</div>
              <div className="text-2xl font-bold text-red-400">{stats.totalGhostsKilled}</div>
            </div>
            <div>
              <div className="text-3xl mb-2">⏱️</div>
              <div className="text-xs text-gray-400">Time Survived</div>
              <div className="text-2xl font-bold text-cyan-400">{formatDuration(stats.timeSurvived)}</div>
            </div>
            <div>
              <div className="text-3xl mb-2">🏆</div>
              <div className="text-xs text-gray-400">Rooms Cleared</div>
              <div className="text-2xl font-bold text-yellow-400">{stats.currentRoom} / {stats.totalRooms}</div>
            </div>
          </div>
        </div>

        {/* Room Progression */}
        <div className="mb-12 flex justify-center gap-4">
          {[1, 2, 3, 4].map((room) => (
            <div
              key={room}
              className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center text-2xl font-bold border-2 border-green-400 animate-pulse"
              style={{ animationDelay: `${room * 0.2}s` }}
            >
              {room}
              <span className="absolute ml-6 mt-6 text-green-300 font-bold">✓</span>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="space-y-4 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onRestart}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-bold rounded-lg transition transform hover:scale-105"
          >
            <span className="inline-block mr-2">🎮</span>
            Play Again
          </button>

          <button
            onClick={onRestart}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold rounded-lg transition transform hover:scale-105"
          >
            <span className="inline-block mr-2">📸</span>
            New Photos
          </button>
        </div>
      </div>
    </div>
  )
}
