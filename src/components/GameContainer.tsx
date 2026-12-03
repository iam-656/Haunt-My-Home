/**
 * GameContainer - Main game wrapper component
 * Manages game lifecycle, state transitions, and UI/rendering
 */

'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Game, GameState, Item } from '@/game/types'
import { GAME_CONFIG } from '@/utils/constants'
import { GameEngine } from '@/game/engine'
import { Renderer } from '@/game/renderer'
import { AudioManager } from '@/game/audio'
import StartScreen from './StartScreen'
import GameHUD from './GameHUD'
import RoomCanvas from './RoomCanvas'
import ItemDisplay from './ItemDisplay'
import RoomButtons from './RoomButtons'
import GameOver from './GameOver'
import VictoryScreen from './VictoryScreen'

export default function GameContainer() {
  const [gameState, setGameState] = useState<GameState>('START')
  const [gameInstance, setGameInstance] = useState<Game | null>(null)
  const [heldItem, setHeldItem] = useState<Item | null>(null)
  const [isAttacking, setIsAttacking] = useState(false)
  const [isGrabbing, setIsGrabbing] = useState(false)
  
  const gameEngineRef = useRef<GameEngine | null>(null)
  const rendererRef = useRef<Renderer | null>(null)
  const audioManagerRef = useRef<AudioManager | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)

  // Initialize audio on first user interaction
  const initializeAudio = useCallback(async () => {
    if (audioManagerRef.current?.isInitialized) return
    audioManagerRef.current = new AudioManager()
    await audioManagerRef.current.initialize()
  }, [])

  // Handle game start
  const handleStartGame = useCallback(
    async (uploadedImages?: File[]) => {
      try {
        await initializeAudio()

        // Create game engine
        const engine = new GameEngine(uploadedImages)
        gameEngineRef.current = engine
        
        // Initialize with first room
        engine.startGame()
        setGameInstance(engine.getGameState())

        // Create renderer
        const canvas = canvasRef.current
        if (canvas) {
          const renderer = new Renderer(canvas)
          rendererRef.current = renderer
        }

        setGameState('PLAYING')
      } catch (error) {
        console.error('Failed to start game:', error)
      }
    },
    [initializeAudio]
  )

  // Handle grab action
  const handleGrab = useCallback(() => {
    if (!gameEngineRef.current) return
    
    setIsGrabbing(true)
    const item = gameEngineRef.current.grabNearestItem()
    if (item) {
      setHeldItem(item)
      audioManagerRef.current?.playSFX('pickup')
    }
    
    // Reset grabbing state after animation
    setTimeout(() => setIsGrabbing(false), 300)
  }, [])

  // Handle attack action
  const handleAttack = useCallback(() => {
    if (!gameEngineRef.current || !heldItem) return
    
    setIsAttacking(true)
    const weaponType = heldItem.type === 'prop' ? 'knife' : heldItem.type
    gameEngineRef.current.attack(weaponType as any)
    audioManagerRef.current?.playSFX('swing')
    
    // Reset attacking state after animation
    setTimeout(() => setIsAttacking(false), 400)
  }, [heldItem])

  // Handle room change
  const handleRoomChange = useCallback((roomNumber: number) => {
    if (!gameEngineRef.current) return
    gameEngineRef.current.changeRoom(roomNumber)
    setGameInstance(gameEngineRef.current.getGameState())
  }, [])

  // Main game loop
  useEffect(() => {
    if (gameState !== 'PLAYING' || !gameEngineRef.current || !rendererRef.current) {
      return
    }

    const engine = gameEngineRef.current
    const renderer = rendererRef.current

    const gameLoop = (currentTime: number) => {
      if (lastTimeRef.current === 0) {
        lastTimeRef.current = currentTime
      }

      const deltaTime = Math.min(currentTime - lastTimeRef.current, 100) // Cap at 100ms
      lastTimeRef.current = currentTime

      // Update game logic
      engine.update(deltaTime)

      // Update game state
      const updatedGameState = engine.getGameState()
      setGameInstance(updatedGameState)

      // Update held item reference
      if (updatedGameState.stats.heldItem) {
        setHeldItem(updatedGameState.stats.heldItem)
      }

      // Render frame
      renderer.render(updatedGameState, deltaTime)

      // Check game state transitions
      if (updatedGameState.state === 'WIN') {
        setGameState('WIN')
      } else if (updatedGameState.state === 'LOSE') {
        setGameState('LOSE')
      } else {
        gameLoopRef.current = requestAnimationFrame(gameLoop)
      }
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop)

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
      lastTimeRef.current = 0
    }
  }, [gameState])

  // Input handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameEngineRef.current) return

      switch (e.key.toLowerCase()) {
        case 'e':
          handleGrab()
          break
        case ' ':
          handleAttack()
          break
        case 'w':
        case 'arrowup':
          gameEngineRef.current.setInputState('moveUp', true)
          break
        case 'a':
        case 'arrowleft':
          gameEngineRef.current.setInputState('moveLeft', true)
          break
        case 's':
        case 'arrowdown':
          gameEngineRef.current.setInputState('moveDown', true)
          break
        case 'd':
        case 'arrowright':
          gameEngineRef.current.setInputState('moveRight', true)
          break
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!gameEngineRef.current) return

      switch (e.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
          gameEngineRef.current.setInputState('moveUp', false)
          break
        case 'a':
        case 'arrowleft':
          gameEngineRef.current.setInputState('moveLeft', false)
          break
        case 's':
        case 'arrowdown':
          gameEngineRef.current.setInputState('moveDown', false)
          break
        case 'd':
        case 'arrowright':
          gameEngineRef.current.setInputState('moveRight', false)
          break
      }
    }

    const handleMouseClick = (e: MouseEvent) => {
      if (gameState !== 'PLAYING') return
      
      // Prioritize attack over grab
      if (heldItem) {
        handleAttack()
      } else {
        handleGrab()
      }
    }

    if (gameState === 'PLAYING') {
      window.addEventListener('keydown', handleKeyDown)
      window.addEventListener('keyup', handleKeyUp)
      window.addEventListener('click', handleMouseClick)
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('click', handleMouseClick)
    }
  }, [gameState, heldItem, handleGrab, handleAttack])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [])

  const handleRestart = useCallback(() => {
    gameEngineRef.current = null
    rendererRef.current = null
    lastTimeRef.current = 0
    setGameInstance(null)
    setHeldItem(null)
    setGameState('START')
  }, [])

  return (
    <div className="w-full h-screen bg-black overflow-hidden">
      {gameState === 'START' && (
        <StartScreen onStart={handleStartGame} />
      )}

      {gameState === 'PLAYING' && gameInstance && (
        <div className="relative w-full h-full">
          <RoomCanvas ref={canvasRef} />
          <GameHUD gameInstance={gameInstance} />
          <ItemDisplay
            heldItem={heldItem}
            isAttacking={isAttacking}
            isGrabbing={isGrabbing}
          />
          <RoomButtons
            currentRoom={gameInstance.stats.currentRoom}
            onRoomChange={handleRoomChange}
          />
        </div>
      )}

      {gameState === 'LOSE' && (
        <GameOver onRestart={handleRestart} />
      )}

      {gameState === 'WIN' && (
        <VictoryScreen onRestart={handleRestart} />
      )}
    </div>
  )
}
