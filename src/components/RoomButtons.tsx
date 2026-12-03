/**
 * RoomButtons - Navigation buttons for switching between rooms
 * Optional for MVP, allows manual room transitions
 */

'use client'

import { GAME_CONFIG } from '@/utils/constants'

interface RoomButtonsProps {
  currentRoom: number
  onRoomChange: (roomNumber: number) => void
}

export default function RoomButtons({
  currentRoom,
  onRoomChange,
}: RoomButtonsProps) {
  const handlePrevRoom = () => {
    if (currentRoom > 1) {
      onRoomChange(currentRoom - 1)
    }
  }

  const handleNextRoom = () => {
    if (currentRoom < GAME_CONFIG.roomCount) {
      onRoomChange(currentRoom + 1)
    }
  }

  return (
    <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-40 flex gap-4">
      <button
        onClick={handlePrevRoom}
        disabled={currentRoom === 1}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold rounded-lg transition"
      >
        ◀ Prev Room
      </button>

      <div className="px-4 py-2 bg-black/60 border border-blue-500/50 rounded-lg text-white font-bold">
        Room {currentRoom} / {GAME_CONFIG.roomCount}
      </div>

      <button
        onClick={handleNextRoom}
        disabled={currentRoom === GAME_CONFIG.roomCount}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold rounded-lg transition"
      >
        Next Room ▶
      </button>
    </div>
  )
}
