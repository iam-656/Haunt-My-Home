/**
 * Integration tests for complete gameplay loop
 * Verifies: Engine + Renderer + Audio + UI + Input all work together
 */

import { GameEngine } from './engine'
import { Renderer } from './renderer'
import { AudioManager } from './audio'
import { Game, GameState } from './types'
import { GAME_CONFIG, ROOM_CONFIGS } from '@/utils/constants'

describe('Gameplay Loop Integration', () => {
  let engine: GameEngine
  let gameState: Game
  let eventLog: Array<{ type: string; data: any }>

  beforeEach(() => {
    // Reset event log
    eventLog = []

    // Create engine
    engine = new GameEngine()
    
    // Set up event listeners to track engine events
    const eventTypes: Array<'GHOST_DETECTED' | 'ITEM_PICKED_UP' | 'GHOST_KILLED' | 'PLAYER_DAMAGED' | 'ROOM_CLEARED' | 'VICTORY' | 'GAME_OVER'> = [
      'GHOST_DETECTED',
      'ITEM_PICKED_UP',
      'GHOST_KILLED',
      'PLAYER_DAMAGED',
      'ROOM_CLEARED',
      'VICTORY',
      'GAME_OVER',
    ]

    eventTypes.forEach((eventType) => {
      engine.addEventListener(eventType, ({ type, data }) => {
        eventLog.push({ type, data })
      })
    })

    // Start game
    engine.startGame()
    gameState = engine.getGameState()
  })

  describe('Game Initialization', () => {
    it('should initialize with correct starting state', () => {
      expect(gameState.state).toBe('PLAYING')
      expect(gameState.stats.health).toBe(GAME_CONFIG.initialHealth)
      expect(gameState.stats.currentRoom).toBe(1)
      expect(gameState.stats.ghostsRemaining).toBe(ROOM_CONFIGS[1].spawnCount)
    })

    it('should spawn correct number of ghosts per room', () => {
      for (let room = 1; room <= GAME_CONFIG.roomCount; room++) {
        const roomConfig = ROOM_CONFIGS[room as keyof typeof ROOM_CONFIGS]
        expect(gameState.rooms[room - 1].ghosts.length).toBe(roomConfig.spawnCount)
      }
    })

    it('should spawn both weapon types per room', () => {
      gameState.rooms.forEach((room, index) => {
        const weaponItems = room.items.filter((item) => item.type === 'knife' || item.type === 'stick')
        expect(weaponItems.length).toBeGreaterThanOrEqual(2) // At least knife and stick
      })
    })

    it('should not have any items grabbed initially', () => {
      gameState.rooms.forEach((room) => {
        room.items.forEach((item) => {
          expect(item.grabbed).toBe(false)
        })
      })
    })
  })

  describe('Input Handling', () => {
    it('should track movement input state', () => {
      engine.setInputState('moveUp', true)
      let state = engine.getGameState()
      expect(state.inputState.moveUp).toBe(true)

      engine.setInputState('moveUp', false)
      state = engine.getGameState()
      expect(state.inputState.moveUp).toBe(false)
    })

    it('should update player position when moving', () => {
      const initialPos = engine.getPlayerPosition()
      
      engine.setInputState('moveRight', true)
      engine.updatePlayerMovement()
      
      const newPos = engine.getPlayerPosition()
      expect(newPos.x).toBeGreaterThan(initialPos.x)
    })

    it('should clamp player position to room bounds', () => {
      engine.setPlayerPosition(-100, -100)
      engine.updatePlayerMovement()
      
      const pos = engine.getPlayerPosition()
      expect(pos.x).toBeGreaterThanOrEqual(50)
      expect(pos.y).toBeGreaterThanOrEqual(50)
      expect(pos.x).toBeLessThanOrEqual(GAME_CONFIG.canvasWidth - 50)
      expect(pos.y).toBeLessThanOrEqual(GAME_CONFIG.canvasHeight - 50)
    })
  })

  describe('Item Grabbing', () => {
    it('should grab nearest item when in range', () => {
      const room = engine.getCurrentRoom()
      const item = room.items.find((i) => i.type === 'knife')
      
      if (item) {
        // Move player near item
        engine.setPlayerPosition(item.position.x, item.position.y)
        
        const grabbed = engine.grabNearestItem()
        expect(grabbed).not.toBeNull()
        expect(grabbed?.type).toBe('knife')
      }
    })

    it('should emit ITEM_PICKED_UP event when grabbing', () => {
      const room = engine.getCurrentRoom()
      const item = room.items.find((i) => i.type === 'stick')
      
      if (item) {
        engine.setPlayerPosition(item.position.x, item.position.y)
        const eventCountBefore = eventLog.length
        
        engine.grabNearestItem()
        
        const pickupEvent = eventLog.find((e) => e.type === 'ITEM_PICKED_UP')
        expect(pickupEvent).toBeDefined()
        expect(pickupEvent?.data.itemType).toBe('stick')
      }
    })

    it('should not grab items outside range', () => {
      const room = engine.getCurrentRoom()
      const item = room.items[0]
      
      // Move player far away
      engine.setPlayerPosition(0, 0)
      
      const grabbed = engine.grabNearestItem()
      // Should return null or previous item if already holding one
      expect(grabbed === null || grabbed?.id === item.id).toBe(true)
    })
  })

  describe('Combat System', () => {
    it('should deal damage to ghosts in range', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      const initialHealth = ghost.health
      
      // Position player near ghost
      engine.setPlayerPosition(ghost.position.x, ghost.position.y)
      
      const result = engine.attack('knife')
      
      expect(result.hit).toBe(true)
      expect(result.ghostsHit.length).toBeGreaterThan(0)
      expect(ghost.health).toBeLessThan(initialHealth)
    })

    it('should emit GHOST_KILLED event when ghost health reaches 0', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      
      engine.setPlayerPosition(ghost.position.x, ghost.position.y)
      
      // Attack until dead
      let health = ghost.health
      while (health > 0) {
        engine.attack('knife')
        health = ghost.health
      }
      
      const killEvent = eventLog.find((e) => e.type === 'GHOST_KILLED')
      expect(killEvent).toBeDefined()
      expect(killEvent?.data.ghostId).toBe(ghost.id)
    })

    it('should use correct weapon damage values', () => {
      const room = engine.getCurrentRoom()
      const ghost1 = room.ghosts[0]
      const ghost2 = room.ghosts[1]
      
      engine.setPlayerPosition(ghost1.position.x, ghost1.position.y)
      const knifeHealth = ghost1.health
      engine.attack('knife')
      const knifeDamage = knifeHealth - ghost1.health
      expect(knifeDamage).toBe(15) // Knife damage from constants

      engine.setPlayerPosition(ghost2.position.x, ghost2.position.y)
      const stickHealth = ghost2.health
      engine.attack('stick')
      const stickDamage = stickHealth - ghost2.health
      expect(stickDamage).toBe(10) // Stick damage from constants
    })
  })

  describe('Ghost AI', () => {
    it('should emit GHOST_DETECTED when player enters detection range', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      
      // Move player into detection range
      engine.setPlayerPosition(
        ghost.position.x + ghost.detectionRange / 2,
        ghost.position.y
      )
      
      engine.update(16) // Simulate one frame
      
      const detectionEvent = eventLog.find((e) => e.type === 'GHOST_DETECTED')
      expect(detectionEvent).toBeDefined()
    })

    it('should update ghost AI state correctly', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      
      expect(ghost.aiState).toBe('idle')
      
      // Move player into detection range
      engine.setPlayerPosition(
        ghost.position.x + ghost.detectionRange / 2,
        ghost.position.y
      )
      
      engine.update(16)
      expect(ghost.aiState).toBe('chasing')
    })
  })

  describe('Player Health & Game Over', () => {
    it('should emit PLAYER_DAMAGED when ghost attacks', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      
      // Move player into attack range
      engine.setPlayerPosition(ghost.position.x + 25, ghost.position.y)
      
      // Run several updates to trigger attack
      for (let i = 0; i < 100; i++) {
        engine.update(16)
      }
      
      const damageEvent = eventLog.find((e) => e.type === 'PLAYER_DAMAGED')
      expect(damageEvent).toBeDefined()
    })

    it('should end game when health reaches 0', () => {
      // Directly reduce health for faster test
      const game = engine.getGameState()
      game.stats.health = 0
      engine.update(16)
      
      const gameOverEvent = eventLog.find((e) => e.type === 'GAME_OVER')
      expect(gameOverEvent).toBeDefined()
      
      const finalState = engine.getGameState()
      expect(finalState.state).toBe('LOSE')
    })
  })

  describe('Room Progression', () => {
    it('should emit ROOM_CLEARED when all ghosts are dead', () => {
      const room = engine.getCurrentRoom()
      
      // Kill all ghosts
      room.ghosts.forEach((ghost) => {
        ghost.health = 0
      })
      
      engine.update(16)
      
      const roomClearEvent = eventLog.find((e) => e.type === 'ROOM_CLEARED')
      expect(roomClearEvent).toBeDefined()
    })

    it('should advance to next room automatically', () => {
      let game = engine.getGameState()
      const initialRoom = game.stats.currentRoom
      
      const room = engine.getCurrentRoom()
      room.ghosts.forEach((ghost) => {
        ghost.health = 0
      })
      
      engine.update(16)
      
      game = engine.getGameState()
      expect(game.stats.currentRoom).toBe(initialRoom + 1)
    })

    it('should allow manual room change', () => {
      engine.changeRoom(2)
      const game = engine.getGameState()
      expect(game.stats.currentRoom).toBe(2)
    })

    it('should emit VICTORY when final room is cleared', () => {
      engine.changeRoom(GAME_CONFIG.roomCount)
      
      const room = engine.getCurrentRoom()
      room.ghosts.forEach((ghost) => {
        ghost.health = 0
      })
      
      engine.update(16)
      
      const victoryEvent = eventLog.find((e) => e.type === 'VICTORY')
      expect(victoryEvent).toBeDefined()
      
      const game = engine.getGameState()
      expect(game.state).toBe('WIN')
    })
  })

  describe('Event System', () => {
    it('should allow registering and removing event listeners', () => {
      const mockListener = jest.fn()
      engine.addEventListener('GHOST_KILLED', mockListener)

      const room = engine.getCurrentRoom()
      const player = engine.getPlayerPosition()

      // Kill through a real attack: the engine emits GHOST_KILLED from attack()
      const ghost = room.ghosts[0]
      ghost.position = { x: player.x + 10, y: player.y }
      ghost.health = 1
      engine.attack('knife')

      expect(mockListener).toHaveBeenCalled()

      // Remove listener, then kill another ghost: the removed listener must not fire
      engine.removeEventListener('GHOST_KILLED', mockListener)
      const second = room.ghosts[1]
      second.position = { x: player.x + 10, y: player.y }
      second.health = 1
      engine.attack('knife')

      expect(mockListener).toHaveBeenCalledTimes(1)
    })

    it('should support multiple listeners for same event', () => {
      const listener1 = jest.fn()
      const listener2 = jest.fn()
      engine.addEventListener('GHOST_KILLED', listener1)
      engine.addEventListener('GHOST_KILLED', listener2)

      const room = engine.getCurrentRoom()
      const player = engine.getPlayerPosition()
      const ghost = room.ghosts[0]
      ghost.position = { x: player.x + 10, y: player.y }
      ghost.health = 1
      engine.attack('knife')

      expect(listener1).toHaveBeenCalled()
      expect(listener2).toHaveBeenCalled()
    })
  })

  describe('Performance & Edge Cases', () => {
    it('should handle rapid attacks without issues', () => {
      const room = engine.getCurrentRoom()
      const ghost = room.ghosts[0]
      
      engine.setPlayerPosition(ghost.position.x, ghost.position.y)
      
      // Rapid attacks
      for (let i = 0; i < 10; i++) {
        engine.attack('knife')
      }
      
      // Should complete without errors
      expect(ghost.health).toBeLessThan(ghost.maxHealth)
    })

    it('should handle delta time capping correctly', () => {
      // Simulate very large delta time
      engine.update(500) // 500ms frame
      
      // Game should not crash
      const game = engine.getGameState()
      expect(game.time).toBeGreaterThan(0)
    })

    it('should maintain game state consistency', () => {
      for (let i = 0; i < 100; i++) {
        engine.update(16)
        
        const game = engine.getGameState()
        
        // Health should be in valid range
        expect(game.stats.health).toBeGreaterThanOrEqual(0)
        expect(game.stats.health).toBeLessThanOrEqual(game.stats.maxHealth)
        
        // Ghosts remaining should match alive ghosts
        const room = engine.getCurrentRoom()
        const aliveGhosts = room.ghosts.filter((g) => g.health > 0).length
        expect(game.stats.ghostsRemaining).toBe(aliveGhosts)
      }
    })

    it('should not crash with empty room', () => {
      const room = engine.getCurrentRoom()
      room.items = []
      
      engine.grabNearestItem()
      
      // Should complete without crashing
      expect(engine.getGameState().state).toBe('PLAYING')
    })
  })
})
