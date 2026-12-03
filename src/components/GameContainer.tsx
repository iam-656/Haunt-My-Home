/**
 * GameContainer - Main game wrapper component
 * Manages game lifecycle, state transitions, and UI/rendering
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { Game, GameState } from '@/game/types'
import { GAME_CONFIG } from '@/utils/constants'
import StartScreen from './StartScreen'
import GameHUD from './GameHUD'
import RoomCanvas from './RoomCanvas'
import GameOver from './GameOver'
import VictoryScreen from './VictoryScreen'

export default function GameContainer() {
  const [gameState, setGameState] = useState<GameState>('START')
  const [gameInstance, setGameInstance] = useState<Game | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleStartGame = async (uploadedImages?: File[]) => {
    // Initialize game with uploaded or demo images
    // This will be implemented by the Engine Agent
    setGameState('PLAYING')
  }

  const handleGameOver = () => {
    setGameState('LOSE')
  }

  const handleVictory = () => {
    setGameState('WIN')
  }

  const handleRestart = () => {
    setGameInstance(null)
    setGameState('START')
  }

  return (
    <div className="w-full h-screen bg-black overflow-hidden">
      {gameState === 'START' && <StartScreen onStart={handleStartGame} />}
      
      {gameState === 'PLAYING' && (
        <div className="relative w-full h-full">
          <RoomCanvas
            ref={canvasRef}
            onGameOver={handleGameOver}
            onVictory={handleVictory}
          />
          <GameHUD gameInstance={gameInstance} />
        </div>
      )}
      
      {gameState === 'LOSE' && <GameOver onRestart={handleRestart} />}
      
      {gameState === 'WIN' && <VictoryScreen onRestart={handleRestart} />}
    </div>
  )
}
