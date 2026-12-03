/**
 * GameContainer - Main game wrapper component
 * Manages game lifecycle, state transitions, and UI/rendering
 * Integrates: GameEngine + Renderer + AudioManager into cohesive gameplay loop
 */

'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Game, GameState, Item } from '@/game/types'
import { GAME_CONFIG } from '@/utils/constants'
import { GameEngine } from '@/game/engine'
import { Renderer } from '@/game/renderer'
import { AudioManager } from '@/game/audio'
import { PerformanceMonitor, formatPerformanceStats } from '@/utils/performanceMonitor'
import { getViewportSize, getResponsiveConfig } from '@/utils/responsiveDesign'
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
  const [performanceStats, setPerformanceStats] = useState<string>('')
  const [viewport, setViewport] = useState(getViewportSize())
  
  const gameEngineRef = useRef<GameEngine | null>(null)
  const rendererRef = useRef<Renderer | null>(null)
  const audioManagerRef = useRef<AudioManager | null>(null)
  const performanceMonitorRef = useRef<PerformanceMonitor | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)
  
  // Input throttling for rapid clicks
  const lastAttackTimeRef = useRef<number>(0)
  const attackCooldownMs = 300
  
  // Debug logging helper
  const debugLog = (message: string, data?: any) => {
    if (typeof window !== 'undefined' && (window as any).__HAUNTED_HOME_DEBUG__) {
      console.log(`[Haunted Home] ${message}`, data || '')
    }
  }

  // Initialize performance monitoring
  useEffect(() => {
    const isDebugMode = typeof window !== 'undefined' && (window as any).__HAUNTED_HOME_DEBUG__
    performanceMonitorRef.current = new PerformanceMonitor(isDebugMode)
  }, [])

  // Handle viewport resize for responsive design
  useEffect(() => {
    const handleResize = () => {
      setViewport(getViewportSize())
      
      // Update canvas size if game is running
      if (canvasRef.current && gameEngineRef.current) {
        const canvas = canvasRef.current
        const responsive = getResponsiveConfig(getViewportSize())
        canvas.width = responsive.canvasWidth
        canvas.height = responsive.canvasHeight
        debugLog('Canvas resized', { width: responsive.canvasWidth, height: responsive.canvasHeight })
      }
    }

    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Initialize audio on first user interaction
  const initializeAudio = useCallback(async () => {
    if (audioManagerRef.current?.isInitialized) return
    try {
      audioManagerRef.current = new AudioManager()
      await audioManagerRef.current.initialize()
      audioManagerRef.current.playAmbient()
      debugLog('Audio initialized and ambient started')
    } catch (error) {
      console.warn('Audio initialization failed (game will continue without audio):', error)
      // Audio is optional - game continues without it
    }
  }, [])

  // Setup event listeners to connect engine to audio
  const setupEngineEventListeners = useCallback((engine: GameEngine) => {
    if (!engine) return
    
    // Ghost detected - play whisper with spatial audio
    engine.addEventListener('GHOST_DETECTED', ({ data }) => {
      const currentRoom = engine.getCurrentRoom()
      if (!currentRoom) return
      
      const ghost = currentRoom.ghosts.find(g => g.id === data.ghostId)
      if (!ghost) return
      
      const playerPos = engine.getPlayerPosition()
      const panValue = audioManagerRef.current?.calculatePan(ghost.position.x, playerPos.x) || 0
      const distance = Math.hypot(ghost.position.x - playerPos.x, ghost.position.y - playerPos.y)
      
      audioManagerRef.current?.playWhisper(panValue, distance)
      debugLog('Ghost detected, whisper played', { ghostId: data.ghostId, pan: panValue })
    })
    
    // Item picked up
    engine.addEventListener('ITEM_PICKED_UP', ({ data }) => {
      audioManagerRef.current?.playSFX('pickup')
      debugLog('Item picked up', { itemType: data.itemType })
    })
    
    // Ghost killed
    engine.addEventListener('GHOST_KILLED', ({ data }) => {
      audioManagerRef.current?.playSFX('ghostKill')
      rendererRef.current?.triggerScreenShake()
      debugLog('Ghost killed', { totalKills: data.totalKills })
    })
    
    // Player damaged
    engine.addEventListener('PLAYER_DAMAGED', ({ data }) => {
      audioManagerRef.current?.playSFX('damage')
      rendererRef.current?.triggerDamageFlash()
      rendererRef.current?.triggerScreenShake()
      debugLog('Player damaged', { damage: data.damage, health: data.health })
    })
    
    // Room cleared
    engine.addEventListener('ROOM_CLEARED', ({ data }) => {
      debugLog('Room cleared', { room: data.room })
    })
    
    // Victory
    engine.addEventListener('VICTORY', ({ data }) => {
      debugLog('Victory!', { timeSurvived: data.timeSurvived })
    })
    
    // Game over
    engine.addEventListener('GAME_OVER', ({ data }) => {
      debugLog('Game over', data)
    })
  }, [])

  // Handle game start
  const handleStartGame = useCallback(
    async (uploadedImages?: File[]) => {
      try {
        debugLog('Starting game with images:', uploadedImages?.length)
        await initializeAudio()

        // Create game engine
        const engine = new GameEngine(uploadedImages)
        gameEngineRef.current = engine
        
        // Wire up engine event listeners for audio reactions
        setupEngineEventListeners(engine)
        
        // Initialize with first room
        engine.startGame()
        setGameInstance(engine.getGameState())

        // Create renderer with responsive canvas sizing
        const canvas = canvasRef.current
        if (canvas) {
          const responsive = getResponsiveConfig(viewport)
          canvas.width = responsive.canvasWidth
          canvas.height = responsive.canvasHeight
          const renderer = new Renderer(canvas)
          rendererRef.current = renderer
          debugLog('Renderer initialized', { width: responsive.canvasWidth, height: responsive.canvasHeight })
        }

        debugLog('Game started on Room 1', { 
          health: engine.getGameState().stats.health,
          ghosts: engine.getGameState().stats.ghostsRemaining 
        })
        setGameState('PLAYING')
      } catch (error) {
        console.error('Failed to start game:', error)
      }
    },
    [initializeAudio, viewport]
  )

  // Handle grab action with input validation
  const handleGrab = useCallback(() => {
    if (!gameEngineRef.current || gameState !== 'PLAYING') return
    
    // Don't grab if already holding a weapon (prevent spam)
    if (heldItem && heldItem.type !== 'prop') return
    
    setIsGrabbing(true)
    const item = gameEngineRef.current.grabNearestItem()
    if (item) {
      setHeldItem(item)
      audioManagerRef.current?.playSFX('pickup')
      debugLog('Item grabbed', { itemType: item.type })
    }
    
    // Reset grabbing state after animation
    setTimeout(() => setIsGrabbing(false), 300)
  }, [heldItem, gameState])

  // Handle attack action with input throttling
  const handleAttack = useCallback(() => {
    if (!gameEngineRef.current || !heldItem || gameState !== 'PLAYING') return
    
    const now = Date.now()
    // Throttle attack input to prevent spam
    if (now - lastAttackTimeRef.current < attackCooldownMs) return
    lastAttackTimeRef.current = now
    
    setIsAttacking(true)
    const weaponType = heldItem.type === 'prop' ? 'knife' : heldItem.type
    const result = gameEngineRef.current.attack(weaponType as any)
    
    if (result.hit) {
      audioManagerRef.current?.playSFX('hit')
      rendererRef.current?.triggerScreenShake()
      rendererRef.current?.triggerHandAttackAnimation()
      debugLog('Attack hit', { ghostsHit: result.ghostsHit.length, damage: result.damage })
    } else {
      audioManagerRef.current?.playSFX('swing')
      debugLog('Attack missed')
    }
    
    // Reset attacking state after animation
    setTimeout(() => setIsAttacking(false), 300)
  }, [heldItem, gameState])

  // Handle room change with validation
  const handleRoomChange = useCallback((roomNumber: number) => {
    if (!gameEngineRef.current || gameState !== 'PLAYING') return
    
    if (roomNumber < 1 || roomNumber > GAME_CONFIG.roomCount) {
      console.warn('Invalid room number:', roomNumber)
      return
    }
    
    gameEngineRef.current.changeRoom(roomNumber)
    setGameInstance(gameEngineRef.current.getGameState())
    setHeldItem(null)
    debugLog('Room changed', { room: roomNumber })
  }, [gameState])

  // FPS monitoring and performance tracking
  useEffect(() => {
    if (gameState !== 'PLAYING' || !performanceMonitorRef.current) {
      return
    }

    // Update performance stats every 500ms for HUD display
    const statsInterval = setInterval(() => {
      const metrics = performanceMonitorRef.current?.getMetrics()
      if (metrics) {
        const isGood = performanceMonitorRef.current?.isPerformanceGood()
        const statusColor = isGood ? '✅' : '⚠️'
        setPerformanceStats(`${statusColor} ${formatPerformanceStats(metrics)}`)
      }
    }, 500)

    return () => clearInterval(statsInterval)
  }, [gameState])

  // Main game loop with performance tracking
  useEffect(() => {
    if (gameState !== 'PLAYING' || !gameEngineRef.current || !rendererRef.current) {
      return
    }

    const engine = gameEngineRef.current
    const renderer = rendererRef.current
    const perfMonitor = performanceMonitorRef.current

    const gameLoop = (currentTime: number) => {
      if (!perfMonitor) return

      // Track frame start
      perfMonitor.frameStart()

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

      // Track frame end for performance monitoring
      perfMonitor.frameEnd()

      // Check game state transitions
      if (updatedGameState.state === 'WIN') {
        debugLog('Victory state reached')
        setGameState('WIN')
      } else if (updatedGameState.state === 'LOSE') {
        debugLog('Game over state reached')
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

  // Input handling with validation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameEngineRef.current || gameState !== 'PLAYING') return

      switch (e.key.toLowerCase()) {
        case 'e':
          e.preventDefault()
          handleGrab()
          break
        case ' ':
          e.preventDefault()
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
      if (!gameEngineRef.current || gameState !== 'PLAYING') return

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
      canvasRef.current?.addEventListener('click', handleMouseClick)
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      canvasRef.current?.removeEventListener('click', handleMouseClick)
    }
  }, [gameState, heldItem, handleGrab, handleAttack])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
      if (audioManagerRef.current) {
        audioManagerRef.current.stopAmbient()
        audioManagerRef.current.dispose()
      }
      debugLog('Component unmounted, resources cleaned up')
    }
  }, [])

  // Handle window resize for responsive canvas
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current
      if (!canvas || !rendererRef.current) return
      
      // Keep canvas at game resolution but scale in CSS
      canvas.style.width = `${Math.min(window.innerWidth, GAME_CONFIG.canvasWidth)}px`
      canvas.style.height = `auto`
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleRestart = useCallback(() => {
    // Stop audio
    audioManagerRef.current?.stopAmbient()
    
    // Clean up refs
    gameEngineRef.current = null
    rendererRef.current = null
    lastTimeRef.current = 0
    lastAttackTimeRef.current = 0
    
    // Reset state
    setGameInstance(null)
    setHeldItem(null)
    setGameState('START')
    
    debugLog('Game restarted')
  }, [])

  return (
    <div className="w-full h-screen bg-black overflow-hidden flex flex-col items-center justify-center">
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
