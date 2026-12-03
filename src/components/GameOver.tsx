/**
 * GameOver - Game over screen (player loss)
 */

'use client'

interface GameOverProps {
  onRestart: () => void
}

export default function GameOver({ onRestart }: GameOverProps) {
  return (
    <div className="flex items-center justify-center w-full h-full bg-gradient-to-b from-red-900 to-black">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-500 mb-4 drop-shadow-lg">
          💀 Game Over
        </h1>
        <p className="text-2xl text-gray-300 mb-12">
          The ghosts got the best of you...
        </p>

        <div className="space-y-4">
          <button
            onClick={onRestart}
            className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition"
          >
            🔄 Try Again
          </button>

          <button
            onClick={onRestart}
            className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition ml-4"
          >
            📸 Change Photos
          </button>
        </div>
      </div>
    </div>
  )
}
