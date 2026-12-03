/**
 * VictoryScreen - Victory screen (player win)
 */

'use client'

interface VictoryScreenProps {
  onRestart: () => void
}

export default function VictoryScreen({ onRestart }: VictoryScreenProps) {
  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-b from-purple-900 to-black">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-purple-400 mb-4 drop-shadow-lg">
          ✨ You Survived!
        </h1>
        <p className="text-2xl text-gray-300 mb-12">
          All ghosts eliminated. The house is yours again.
        </p>

        <div className="space-y-4">
          <button
            onClick={onRestart}
            className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition"
          >
            🎮 Play Again
          </button>

          <button
            onClick={onRestart}
            className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition ml-4"
          >
            📸 New Photos
          </button>
        </div>
      </div>
    </div>
  )
}
